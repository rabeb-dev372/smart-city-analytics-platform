const DEFAULT_API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const STORAGE_KEY_API = "neosousse_api_url";

export function getDefaultApiBase() {
  return DEFAULT_API_BASE;
}

export function getApiBase() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_API);
    if (saved && saved.trim()) return saved.trim().replace(/\/+$/, "");
  } catch {
    // localStorage indisponible
  }
  return DEFAULT_API_BASE;
}

export function getWsBase() {
  return getApiBase().replace(/^http(s?):\/\//i, "ws$1://");
}

export function setApiBase(url) {
  try {
    const clean = String(url ?? "").trim().replace(/\/+$/, "");
    if (!clean) {
      localStorage.removeItem(STORAGE_KEY_API);
    } else {
      localStorage.setItem(STORAGE_KEY_API, clean);
    }
  } catch {
    // localStorage indisponible
  }
}

async function apiGet(path) {
  const res = await fetch(`${getApiBase()}${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    let detail = "";
    try {
      const payload = await res.json();
      detail = payload?.detail ? ` — ${payload.detail}` : "";
    } catch {
      // ignorer
    }
    throw new Error(`HTTP ${res.status} sur ${path}${detail}`);
  }
  return res.json();
}

export function fetchHealth() {
  return apiGet("/health");
}

export function fetchZones() {
  return apiGet("/zones");
}

export function fetchZonesDisponibilite(fraicheurHeures = 24) {
  const h = Math.max(1, Math.min(8760, Math.round(Number(fraicheurHeures) || 24)));
  return apiGet(`/zones/disponibilite?fraicheur_heures=${h}`);
}

export function fetchZonesPollution(heures = 24, limite = 50, unite = null) {
  const h = Math.max(1, Math.min(8760, Math.round(Number(heures) || 24)));
  const lim = Math.max(1, Math.min(50, Math.round(Number(limite) || 50)));
  const q = new URLSearchParams({ heures: String(h), limite: String(lim) });
  if (unite) q.set("unite", String(unite));
  return apiGet(`/zones/pollution?${q.toString()}`);
}

export function fetchCapteurs({ typeCap, statut, zoneId, inclureRetires = false, limite = 200 } = {}) {
  const q = new URLSearchParams({ limite: String(limite) });
  if (typeCap) q.set("type_cap", typeCap);
  if (statut) q.set("statut", statut);
  if (zoneId) q.set("zone_id", zoneId);
  if (inclureRetires) q.set("inclure_retires", "true");
  return apiGet(`/capteurs?${q.toString()}`);
}

export function fetchEnergieResume(heures = 24) {
  const h = Math.max(1, Math.min(720, Math.round(Number(heures) || 24)));
  return apiGet(`/capteurs/energie/resume?heures=${h}`);
}

export function fetchMesuresSeries(typeCap = "qualite_air", heures = 24, idZone = "") {
  const h = Math.max(1, Math.min(720, Math.round(Number(heures) || 24)));
  const q = new URLSearchParams({ type_cap: typeCap, heures: String(h) });
  if (idZone) q.set("id_zone", idZone);
  return apiGet(`/capteurs/mesures?${q.toString()}`);
}

export function fetchEngagementCarbone(limite = 20) {
  const lim = Math.max(1, Math.min(100, Math.round(Number(limite) || 20)));
  return apiGet(`/citoyens/engagement-carbone?limite=${lim}`);
}

export function fetchInterventions({ nature, statut, limite = 100 } = {}) {
  const q = new URLSearchParams({ limite: String(limite) });
  if (nature) q.set("nature", nature);
  if (statut) q.set("statut", statut);
  return apiGet(`/interventions?${q.toString()}`);
}

export function fetchInterventionsPredictivesMois(inclureEnCours = false) {
  return apiGet(
    `/interventions/predictives/mois?inclure_en_cours=${inclureEnCours ? "true" : "false"}`
  );
}

export function fetchTopTrajetsCo2(limite = 20, filtreAutonome = false) {
  const lim = Math.max(1, Math.min(100, Math.round(Number(limite) || 20)));
  return apiGet(
    `/trajets/autonomes/top-co2?limite=${lim}&filtre_autonome=${filtreAutonome ? "true" : "false"}`
  );
}

export function fetchVehicules(autonomeSeulement = false) {
  return apiGet(
    `/trajets/vehicules?autonome_seulement=${autonomeSeulement ? "true" : "false"}`
  );
}

export async function postMesure({ uuid_capteur, valeur, unite }) {
  const res = await fetch(`${getApiBase()}/capteurs/mesures`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      uuid_capteur,
      valeur: Number(valeur),
      unite: String(unite ?? "").trim(),
    }),
  });
  if (!res.ok) {
    let detail = "";
    try {
      const payload = await res.json();
      detail = payload?.detail ? ` — ${payload.detail}` : "";
    } catch {
      // ignorer
    }
    throw new Error(`HTTP ${res.status} sur /capteurs/mesures${detail}`);
  }
  return res.json();
}
