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

export function fmtNum(value, decimals = 1, fallback = "—") {
  const n = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(n)) {
    return fallback;
  }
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

export function downloadCsv(filename, rows) {
  const escape = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = rows.map((row) => row.map(escape).join(";")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
