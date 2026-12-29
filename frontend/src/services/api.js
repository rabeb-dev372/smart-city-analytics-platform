const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export function getApiBase() {
  return API_BASE;
}

function normalizeList(payload) {
  if (Array.isArray(payload)) {
    return { items: payload, count: payload.length };
  }
  if (Array.isArray(payload?.items)) {
    return payload;
  }
  if (Array.isArray(payload?.data)) {
    return { ...payload, items: payload.data };
  }
  return { items: [], count: 0 };
}

async function apiGet(path, { fallback = null } = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} sur${path}`);
    }
    return await res.json();
  } catch (err) {
    if (fallback !== null) {
      return typeof fallback === "function" ? fallback(err) : fallback;
    }
    throw err;
  }
}

export function fetchHealth() {
  return apiGet("/health");
}

export function fetchZones() {
  return apiGet("/zones").then(normalizeList);
}

export function fetchEngagementCarbone(limite = 20) {
  return apiGet(`/citoyens/engagement-carbone?limite=${encodeURIComponent(limite)}`).then( (payload) => ({ ...normalizeList(payload), methode: payload?.methode \vert{}\vert{} "", }) ); }  export function fetchCapteurs(limite = 200, extraParams = {}) { const params = new URLSearchParams({ limite: String(limite) }); Object.entries(extraParams).forEach(([key, value]) => { if (value !== undefined && value !== null && value !== "") { params.set(key, String(value)); } }); return apiGet(`/capteurs?${params.toString()}`).then(normalizeList);
}

export function fetchOverviewKpis() {
  return apiGet("/analytics/kpis", { fallback: null });
}

export function fetchZonesDisponibilite(heures = 24) {
  return apiGet(`/zones/disponibilite?heures=${encodeURIComponent(heures)}`, { fallback: { items: [] }, }).then(normalizeList); }  export function fetchZonesPollution(heures = 24, limite = 20) { const params = new URLSearchParams({ heures: String(heures), limite: String(limite), }); return apiGet(`/zones/pollution?${params.toString()}`, {
    fallback: { items: [] },
  }).then(normalizeList);
}

export function fetchMesuresSeries(typeCap = "qualite_air", heures = 24) {
  const params = new URLSearchParams({
    type_cap: String(typeCap),
    heures: String(heures),
  });
  return apiGet(`/capteurs/mesures?${params.toString()}`, { fallback: { items: [], unite: "" }, }).then((payload) => ({ ...normalizeList(payload), unite: payload?.unite \vert{}\vert{} "", })); }  export function fetchInterventions({ limite = 50, statut, priorite } = {}) { const params = new URLSearchParams({ limite: String(limite) }); if (statut) params.set("statut", String(statut)); if (priorite) params.set("priorite", String(priorite)); return apiGet(`/interventions?${params.toString()}`, {
    fallback: { items: [] },
  }).then(normalizeList);
}

export function fetchInterventionsPredictivesMois(refresh = false) {
  const params = new URLSearchParams({ refresh: String(Boolean(refresh)) });
  return apiGet(`/interventions/predictives-mois?${params.toString()}`, { fallback: { summary: null }, }); }  export function fetchTopTrajetsCo2(limite = 15, onlyActive = true) { const params = new URLSearchParams({ limite: String(limite), only_active: String(Boolean(onlyActive)), }); return apiGet(`/trajets/top-co2?${params.toString()}`, {
    fallback: { items: [] },
  }).then(normalizeList);
}

export function fetchVehicules(onlyActive = false) {
  const params = new URLSearchParams({ only_active: String(Boolean(onlyActive)) });
  return apiGet(`/vehicules?${params.toString()}`, { fallback: { items: [] }, }).then(normalizeList); }  export function fetchRapportAir(heures = 24) { return apiGet(`/rapports/air?heures=${encodeURIComponent(heures)}`, {
    fallback: { items: [] },
  }).then(normalizeList);
}
