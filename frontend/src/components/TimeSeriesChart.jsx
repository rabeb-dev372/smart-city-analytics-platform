/**
 * Graphique SVG linéaire/aire avec mise à l'échelle dynamique sur l'axe Y,
 * protection contre les séries vides ou à 1 point, et repères min/max.
 */
export function TimeSeriesChart({ points = [], unite = "", color = "#12aeca" }) {
  const valid = (Array.isArray(points) ? points : [])
    .map((p) => ({
      label: p.label ?? "",
      value: Number(p.value),
    }))
    .filter((p) => Number.isFinite(p.value));

  if (valid.length === 0) {
    return (
      <div className="chart-empty">
        Aucune mesure disponible pour cette période.
      </div>
    );
  }

  const width = 620;
  const height = 220;
  const padLeft = 48;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMin = Math.min(...valid.map((d) => d.value));
  const rawMax = Math.max(...valid.map((d) => d.value));
  const span = rawMax - rawMin || Math.max(Math.abs(rawMax) * 0.2, 1);
  const yMin = Math.max(0, rawMin - span * 0.15);
  const yMax = rawMax + span * 0.15;
  const yRange = yMax - yMin || 1;

  const xAt = (idx) =>
    valid.length === 1
      ? padLeft + plotW / 2
      : padLeft + (idx * plotW) / (valid.length - 1);
  const yAt = (val) => padTop + plotH - ((val - yMin) / yRange) * plotH;

  const polyline = valid.map((d, i) => `${xAt(i)},${yAt(d.value)}`).join(" ");
  const area = `${xAt(0)},${padTop + plotH} ${polyline} ${xAt(valid.length - 1)},${padTop + plotH}`;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMin + t * yRange);
  const labelStep = Math.max(1, Math.ceil(valid.length / 6));
  const displayedLabels = valid.filter((_, i) => i % labelStep === 0 || i === valid.length - 1);

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img" aria-label="Évolution temporelle">
        {ticks.map((val, i) => {
          const y = yAt(val);
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#edf1f5"
                strokeDasharray="4 4"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#7f90a4"
              >
                {val >= 100 ? Math.round(val) : val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {valid.length > 1 && <polygon points={area} fill={color} opacity="0.11" />}
        {valid.length > 1 && (
          <polyline
            points={polyline}
            fill="none"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {valid.map((d, i) => (
          <circle key={i} cx={xAt(i)} cy={yAt(d.value)} r="3.4" fill={color}>
            <title>{`${d.label} : ${d.value} ${unite}`.trim()}</title>
          </circle>
        ))}
      </svg>

      <div className="chart-labels">
        {displayedLabels.map((d, i) => (
          <span key={`${d.label}-${i}`}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}
