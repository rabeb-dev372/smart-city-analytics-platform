export const SENSOR_TYPE_LABELS = {
  qualite_air: "Qualité de l'air",
  trafic: "Trafic",
  energie: "Énergie",
  dechets: "Déchets",
  eclairage: "Éclairage public",
  temperature: "Température",
  bruit: "Bruit",
};

export const STATUS_LABELS = {
  actif: "Actif",
  maintenance: "Maintenance",
  hors_ligne: "Hors service",
  retire: "Retiré",
  validee: "Validée",
  en_cours: "En cours",
  planifiee: "Planifiée",
  annulee: "Annulée",
};

export const NATURE_LABELS = {
  predictive: "Prédictive",
  corrective: "Corrective",
  curative: "Curative",
};

// Coordonnées de référence des arrondissements de Sousse
// (le backend actuel ne renvoie pas lat/lng dans /zones ni /zones/pollution).
export const SOUSSE_ZONE_COORDS = {
  "sousse medina": [35.8256, 10.6408],
  sahloul: [35.8355, 10.593],
  khezama: [35.8505, 10.613],
  msaken: [35.7295, 10.5805],
  "hay riadh": [35.793, 10.591],
  "hammam sousse": [35.861, 10.598],
  akouda: [35.871, 10.566],
  "kalaa kebira": [35.871, 10.536],
  "bou jaafar": [35.8315, 10.6405],
  "port el kantaoui": [35.892, 10.598],
};

export function normalizeZoneKey(label) {
  return String(label ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function getZoneCoords(nomZone) {
  return SOUSSE_ZONE_COORDS[normalizeZoneKey(nomZone)] || null;
}

export function fmtNum(value, decimals = 1, fallback = "—") {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return n.toLocaleString("fr-FR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtShortId(uuid) {
  if (!uuid) return "—";
  const s = String(uuid);
  return s.length > 13 ? `${s.slice(0, 8)}…${s.slice(-4)}` : s;
}

export function niveauQualite(moyenne) {
  const v = Number(moyenne);
  if (!Number.isFinite(v)) return "Inconnu";
  if (v <= 15) return "Bon";
  if (v <= 25) return "Modéré";
  if (v <= 35) return "Dégradé";
  return "Alerte";
}

export function pollutionColor(value) {
  const v = Number(value);
  if (!Number.isFinite(v)) return "#94a3b8";
  if (v <= 15) return "#16a34a";
  if (v <= 25) return "#eab308";
  if (v <= 35) return "#f97316";
  return "#dc2626";
}

export function pollutionBadgeClass(niveau) {
  if (niveau === "Bon") return "actif";
  if (niveau === "Modéré") return "maintenance";
  if (niveau === "Dégradé") return "warning";
  return "hors_ligne";
}

export function availabilityColor(pct) {
  const v = Number(pct);
  if (!Number.isFinite(v)) return "#94a3b8";
  if (v >= 80) return "#16a085";
  if (v >= 50) return "#e5a63a";
  return "#d45c61";
}

export function statusColor(statut) {
  switch (statut) {
    case "actif":
      return "#16a085";
    case "maintenance":
      return "#e5a63a";
    case "hors_ligne":
      return "#d45c61";
    case "retire":
      return "#94a3b8";
    default:
      return "#0ea5e9";
  }
}

export function isAutonomeVehicle(vehicule) {
  const type = String(vehicule?.type_v ?? "").toLowerCase();
  const energie = String(vehicule?.energie ?? "").toLowerCase();
  return type.includes("autonome") || energie.includes("autonome");
}

/**
 * Calcule des KPIs globaux à partir des réponses réelles du backend actuel
 * (qui n'expose pas de route /kpi/overview).
 */
export function computeOverviewKpis({
  zones = [],
  disponibilite = [],
  pollution = [],
  citoyens = [],
  predictives = null,
  trajets = [],
} = {}) {
  const totalCapteurs = disponibilite.reduce((s, z) => s + Number(z.total_capteurs || 0), 0);
  const capteursActifs = disponibilite.reduce((s, z) => s + Number(z.capteurs_actifs || 0), 0);
  const capteursMaintenance = disponibilite.reduce(
    (s, z) => s + Number(z.capteurs_maintenance || 0),
    0
  );
  const capteursHorsLigne = disponibilite.reduce(
    (s, z) => s + Number(z.capteurs_hors_ligne || 0),
    0
  );
  const capteursRetires = disponibilite.reduce((s, z) => s + Number(z.capteurs_retires || 0), 0);
  const totalHorsRetires = Math.max(0, totalCapteurs - capteursRetires);

  // Taux cohérent avec la formule SQL du backend (dénominateur = total_capteurs)
  const tauxDisponibilitePct =
    totalCapteurs > 0 ? (100 * capteursActifs) / totalCapteurs : 0;
  const tauxHorsRetiresPct =
    totalHorsRetires > 0 ? (100 * capteursActifs) / totalHorsRetires : 0;

  // Moyenne pondérée par nombre de mesures sur /zones/pollution
  const totalMesuresPoll = pollution.reduce((s, z) => s + Number(z.nb_mesures || 0), 0);
  const pm25Moyen =
    totalMesuresPoll > 0
      ? pollution.reduce(
          (s, z) => s + Number(z.moyenne_pollution || 0) * Number(z.nb_mesures || 0),
          0
        ) / totalMesuresPoll
      : null;
  const pm25Pic =
    pollution.length > 0
      ? Math.max(...pollution.map((z) => Number(z.pic_pollution || 0)))
      : null;
  const airUnit = pollution.find((z) => z.unite)?.unite || "µg/m3";

  const co2EviteTrajets = trajets.reduce((s, t) => s + Number(t.economie_co2 || 0), 0);
  const nbVehicules = new Set(trajets.map((t) => t.imm).filter(Boolean)).size;
  const nbVehiculesAutonomes = new Set(
    trajets.filter(isAutonomeVehicle).map((t) => t.imm).filter(Boolean)
  ).size;

  const scoreCitoyenMoyen =
    citoyens.length > 0
      ? citoyens.reduce((s, c) => s + Number(c.score_ecologique || 0), 0) / citoyens.length
      : null;

  return {
    nb_zones: zones.length || disponibilite.length,
    total_capteurs: totalCapteurs,
    total_hors_retires: totalHorsRetires,
    capteurs_operationnels: capteursActifs,
    capteurs_maintenance: capteursMaintenance,
    capteurs_hors_ligne: capteursHorsLigne,
    capteurs_retires: capteursRetires,
    taux_disponibilite_pct: tauxDisponibilitePct,
    taux_hors_retires_pct: tauxHorsRetiresPct,
    pm25_moyen: pm25Moyen,
    pm25_pic: pm25Pic,
    air_unite: airUnit,
    nb_mesures_pollution: totalMesuresPoll,
    nb_citoyens: citoyens.length,
    score_citoyen_moyen: scoreCitoyenMoyen,
    nb_predictives_mois: predictives ? Number(predictives.nb_interventions || 0) : null,
    co2_evite_predictives: predictives ? Number(predictives.economie_co2_totale || 0) : null,
    cout_predictives_mois: predictives ? Number(predictives.cout_total || 0) : null,
    nb_vehicules: nbVehicules,
    nb_vehicules_autonomes: nbVehiculesAutonomes,
    co2_evite_trajets: co2EviteTrajets,
  };
}

/**
 * Agrège une synthèse de flotte à partir de /trajets/autonomes/top-co2
 * (car le backend actuel ne fournit pas d'endpoint /vehicules).
 */
export function deriveVehiclesFromTrajets(trajets = []) {
  const byImm = new Map();
  for (const t of trajets) {
    if (!t?.imm) continue;
    const prev = byImm.get(t.imm) || {
      imm: t.imm,
      type_v: t.type_v || "—",
      energie: t.energie || "—",
      est_autonome: isAutonomeVehicle(t),
      nb_trajets: 0,
      duree_totale_min: 0,
      economie_co2_totale: 0,
      meilleur_trajet_co2: 0,
      dernier_depart: "",
    };
    const eco = Number(t.economie_co2 || 0);
    const stamp = `${t.date_depart || ""} ${String(t.heure_depart || "").slice(0, 5)}`.trim();
    prev.nb_trajets += 1;
    prev.duree_totale_min += Number(t.duree_min || 0);
    prev.economie_co2_totale += eco;
    prev.meilleur_trajet_co2 = Math.max(prev.meilleur_trajet_co2, eco);
    if (stamp > prev.dernier_depart) prev.dernier_depart = stamp;
    byImm.set(t.imm, prev);
  }
  return Array.from(byImm.values()).sort(
    (a, b) => b.economie_co2_totale - a.economie_co2_totale
  );
}

export function recommandationAir(niveau, alerteDonnee) {
  if (alerteDonnee) {
    return "Vérifier le capteur (maintenance ou intervention corrective en cours).";
  }
  if (niveau === "Alerte") {
    return "Activer l'alerte citoyenne, limiter le trafic thermique et renforcer les navettes électriques.";
  }
  if (niveau === "Dégradé") {
    return "Surveiller l'évolution horaire et recommander la mobilité douce aux personnes sensibles.";
  }
  if (niveau === "Modéré") {
    return "Situation acceptable, maintenir la surveillance continue.";
  }
  return "Bonne qualité de l'air.";
}

export function downloadTextFile(filename, content, mimeType = "text/plain;charset=utf-8;") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename, rows) {
  const escape = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = rows.map((row) => row.map(escape).join(";")).join("\n");
  downloadTextFile(filename, "\uFEFF" + csv, "text/csv;charset=utf-8;");
}
