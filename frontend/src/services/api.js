const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} sur ${path}`);
  }
  return res.json();
}

export function fetchHealth() {
  return apiGet("/health");
}

export function fetchZones() {
  return apiGet("/zones");
}

export function fetchEngagementCarbone(limite = 10) {
  return apiGet(`/citoyens/engagement-carbone?limite=${limite}`);
}
