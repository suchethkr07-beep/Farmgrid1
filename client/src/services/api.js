const API_BASE = import.meta.env.VITE_API_URL || "/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    throw new Error(payload.message || `Request failed (${res.status})`);
  }
  return payload.data;
}

export const api = {
  health: () => request("/health"),
  demoUsers: () => request("/auth/demo-users"),
  login: (credentials) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
  register: (data) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  getFarms: () => request("/farms"),
  createFarm: (data) =>
    request("/farms", { method: "POST", body: JSON.stringify(data) }),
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
  getBookings: () => request("/bookings"),
  createBooking: (data) =>
    request("/bookings", { method: "POST", body: JSON.stringify(data) }),
  updateBooking: (id, data) =>
    request(`/bookings/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  getConflicts: () => request("/conflicts"),
  resolveConflict: (id, data) =>
    request(`/conflicts/${id}/resolve`, { method: "POST", body: JSON.stringify(data) }),
  getWeatherRisks: () => request("/weather-risks"),
};
