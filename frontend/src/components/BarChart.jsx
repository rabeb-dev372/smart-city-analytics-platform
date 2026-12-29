/**
 * Graphique en barres horizontales simple, responsive et accessible
 * alimenté directement par les agrégats backend (Q1 pollution / Q2 disponibilité).
 */
export function BarChart({ items = [], unit = "", maxValue = null, emptyMessage = "Aucune donnée disponible." }) {
  const valid = (Array.isArray(items) ? items : [])
    .map((it) => ({
      label: it.label ?? "—",
      value: Number(it.value),
      color: it.color || "#12aeca",
      sublabel: it.sublabel || "",
      badge: it.badge || "",
    }))
    .filter((it) => Number.isFinite(it.value));

  if (valid.length === 0) {
    return <div className="chart-empty">{emptyMessage}</div>;
  }

  const computedMax =
    maxValue != null && Number.isFinite(Number(maxValue)) && Number(maxValue) > 0
      ? Number(maxValue)
      : Math.max(...valid.map((it) => it.value), 1);

  return (
    <div className="bar-chart">
      {valid.map((it, idx) => {
        const pct = Math.min(100, Math.max(0, (it.value / computedMax) * 100));
        return (
          <div className="bar-row" key={`${it.label}-${idx}`}>
            <div className="bar-meta">
              <span className="bar-label">
                {it.label}
                {it.badge && <span className="bar-badge">{it.badge}</span>}
              </span>
              <span className="bar-value">
                <strong>
                  {it.value.toLocaleString("fr-FR", { maximumFractionDigits: 2 })}
                  {unit ? ` ${unit}` : ""}
                </strong>
                {it.sublabel && <small> · {it.sublabel}</small>}
              </span>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{ width: `${pct}%`, background: it.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
