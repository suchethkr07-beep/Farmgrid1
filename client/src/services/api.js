const API_BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_STORAGE_KEY = "farmgrid_auth_token";

let authToken =
  typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;

export function setAuthToken(token) {
  authToken = token || null;
  if (typeof window !== "undefined") {
    if (authToken) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, authToken);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
}

export function getAuthToken() {
  return authToken;
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  const hadToken = Boolean(headers.Authorization || authToken);
  if (authToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    if (
      res.status === 401 &&
      hadToken &&
      !path.startsWith("/auth/login") &&
      !path.startsWith("/auth/register") &&
      !path.startsWith("/auth/demo-login")
    ) {
      setAuthToken(null);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("farmgrid:auth-expired"));
      }
    }
    throw new Error(payload.message || `Request failed (${res.status})`);
  }
  return payload.data;
}

export const api = {
  health: () => request("/health"),
  me: () => request("/auth/me"),
  demoUsers: () => request("/auth/demo-users"),
  demoLogin: (userId) =>
    request("/auth/demo-login", { method: "POST", body: JSON.stringify({ userId }) }),
  login: (credentials) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
  register: (data) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  getFarms: () => request("/farms"),
  createFarm: (data) =>
    request("/farms", { method: "POST", body: JSON.stringify(data) }),
  updateFarm: (id, data) =>
    request(`/farms/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  createPlot: (farmId, data) =>
    request(`/farms/${farmId}/plots`, { method: "POST", body: JSON.stringify(data) }),
  updatePlot: (plotId, data) =>
    request(`/plots/${plotId}`, { method: "PATCH", body: JSON.stringify(data) }),
  getEquipment: (query = "") => request(`/equipment${query}`),
  createEquipment: (data) =>
    request("/equipment", { method: "POST", body: JSON.stringify(data) }),
  updateEquipment: (id, data) =>
    request(`/equipment/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  getRequests: () => request("/requests"),
  createRequest: (data) =>
    request("/requests", { method: "POST", body: JSON.stringify(data) }),
  updateRequest: (id, data) =>
    request(`/requests/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  getBookings: () => request("/bookings"),
  createBooking: (data) =>
    request("/bookings", { method: "POST", body: JSON.stringify(data) }),
  updateBooking: (id, data) =>
    request(`/bookings/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  getConflicts: () => request("/conflicts"),
  resolveConflict: (id, data) =>
    request(`/conflicts/${id}/resolve`, { method: "POST", body: JSON.stringify(data) }),
  getWeatherRisks: (params) => {
    if (!params) return request("/weather-risks");
    const qs = new URLSearchParams();
    if (params.lat !== undefined) qs.set("lat", String(params.lat));
    if (params.lng !== undefined) qs.set("lng", String(params.lng));
    if (params.location) qs.set("location", String(params.location));
    const suffix = qs.toString();
    return request(suffix ? `/weather-risks?${suffix}` : "/weather-risks");
  },
};
