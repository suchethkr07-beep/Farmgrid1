import { prisma } from "../utils/prisma.js";

function mapProbabilityToRisk(probPct) {
  const p = Number(probPct);
  if (!Number.isFinite(p)) return "LOW";
  if (p >= 75) return "SEVERE";
  if (p >= 55) return "HIGH";
  if (p >= 30) return "MEDIUM";
  return "LOW";
}

async function fetchOpenMeteoForecast({ lat, lng, location }) {
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (
    !Number.isFinite(latNum) ||
    !Number.isFinite(lngNum) ||
    latNum < -90 ||
    latNum > 90 ||
    lngNum < -180 ||
    lngNum > 180
  ) {
    return null;
  }

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(latNum));
  url.searchParams.set("longitude", String(lngNum));
  url.searchParams.set("daily", "precipitation_probability_max");
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "2");

  try {
    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;

    const payload = await res.json();
    const dates = payload?.daily?.time;
    const probs = payload?.daily?.precipitation_probability_max;
    if (!Array.isArray(dates) || !Array.isArray(probs) || dates.length === 0) {
      return null;
    }

    const probPct = Number(probs[0]);
    if (!Number.isFinite(probPct)) return null;

    return {
      id: `meteo-${latNum.toFixed(3)}-${lngNum.toFixed(3)}-${dates[0]}`,
      location: location || `${latNum.toFixed(2)}, ${lngNum.toFixed(2)}`,
      date: dates[0],
      rainProbability: Math.max(0, Math.min(1, probPct / 100)),
      riskLevel: mapProbabilityToRisk(probPct),
      source: "open-meteo",
    };
  } catch {
    return null;
  }
}

export const weatherRiskService = {
  async list(query = {}) {
    const { lat, lng, location } = query;

    if (lat !== undefined && lng !== undefined) {
      const forecast = await fetchOpenMeteoForecast({ lat, lng, location });
      if (!forecast) {
        return {
          available: false,
          message: "Forecast unavailable",
          forecasts: [],
        };
      }
      return {
        available: true,
        message: null,
        forecasts: [forecast],
      };
    }

    const farms = await prisma.farm.findMany({
      orderBy: { createdAt: "asc" },
    });

    const uniqueTargets = [];
    const seen = new Set();
    for (const farm of farms) {
      const fLat = Number(farm.latitude);
      const fLng = Number(farm.longitude);
      if (!Number.isFinite(fLat) || !Number.isFinite(fLng)) continue;
      const key = `${fLat.toFixed(2)}:${fLng.toFixed(2)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      uniqueTargets.push({
        lat: fLat,
        lng: fLng,
        location: farm.location || farm.name,
      });
      if (uniqueTargets.length >= 5) break;
    }

    if (uniqueTargets.length === 0) {
      return {
        available: false,
        message: "Forecast unavailable",
        forecasts: [],
      };
    }

    const results = await Promise.all(uniqueTargets.map((target) => fetchOpenMeteoForecast(target)));
    const forecasts = results.filter(Boolean);

    if (forecasts.length === 0) {
      return {
        available: false,
        message: "Forecast unavailable",
        forecasts: [],
      };
    }

    return {
      available: true,
      message: null,
      forecasts,
    };
  },
};
