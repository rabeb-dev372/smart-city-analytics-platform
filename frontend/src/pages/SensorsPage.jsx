import { useEffect, useState } from "react";
import { BarChart } from "../components/BarChart.jsx";
import { MetricCard } from "../components/MetricCard.jsx";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { TimeSeriesChart } from "../components/TimeSeriesChart.jsx";
import { fetchMesuresSeries } from "../services/api.js";
import {
  availabilityColor,
  fmtNum,
  fmtShortId,
  SENSOR_TYPE_LABELS,
  STATUS_LABELS,
} from "../utils/format.js";

const CHART_COLORS = {
  qualite_air: "#12aeca",
  trafic: "#2563eb",
  energie: "#d97706",
  dechets: "#16a34a",
  eclairage: "#7c3aed",
  temperature: "#ef4444",
  bruit: "#475569",
};

const SENSOR_TYPES = Object.keys(CHART_COLORS);

export function SensorsPage({
  capteurs = [],
  energieResume = null,
  disponibilite = [],
  heures = 24,
  onChangeHeures,
}) {
  const [selectedType, setSelectedType] = useState("qualite_air");
  const [series, setSeries] = useState({ items: [], unite: "" });
  const [loadingSeries, setLoadingSeries] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingSeries(true);

    fetchMesuresSeries(selectedType, Math.min(heures, 720))
      .then((res) => {
        if (!cancelled) {
          setSeries({ items: Array.isArray(res?.items) ? res.items : [], unite: res?.unite || "" });
        }
      })
      .catch(() => {
        if (!cancelled) setSeries({ items: [], unite: "" });
      })
      .finally(() => {
        if (!cancelled) setLoadingSeries(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedType, heures]);

  const points = series.items.map((it) => {
    const dt = it?.horodatage ? new Date(it.horodatage) : null;
    const label =
      dt && !Number.isNaN(dt.getTime())
        ? `${String(dt.getHours()).padStart(2, "0")}:00`
        : String(it?.horodatage || "").slice(11, 16);
    return { label, value: it?.moyenne };
  });

  const dispoBars = [...disponibilite]
    .sort((a, b) => Number(b.taux_disponibilite_pct || 0) - Number(a.taux_disponibilite_pct || 0))
    .map((z) => ({
      label: z.nom_zone,
      value: z.taux_disponibilite_pct,
      color: availabilityColor(z.taux_disponibilite_pct),
      sublabel: `${z.capteurs_actifs}/${z.total_parc_actif ?? z.total_capteurs} actifs`,
    }));

  const filteredCapteurs = capteurs.filter(
    (c) => (c.type_cap || "").toLowerCase() === selectedType
  );

  return (
    <>
      <SectionHeader
        title="Capteurs, Séries temporelles & Disponibilité (Q2)"
        description="Mesures horaires agrégées (GET /capteurs/mesures), consommation énergétique et taux de disponibilité par arrondissement."
        right={
          <div className="toolbar">
            {[12, 24, 48, 168].map((h) => (
              <button
                key={h}
                type="button"
                className={heures === h ? "chip active" : "chip"}
                onClick={() => onChangeHeures?.(h)}
              >
                {h === 168 ? "7 jours" : `${h}h`}
              </button>
            ))}
          </div>
        }
      />

      {energieResume && (
        <div className="metrics-grid">
          <MetricCard
            icon="⌁"
            title="Capteurs suivis"
            value={String(capteurs.length)}
            subtitle="Parc actif"
          />
          <MetricCard
            icon="ϟ"
            title="Compteurs énergie"
            value={String(energieResume.smart_meters_count)}
            subtitle="Type energie"
          />
          <MetricCard
            icon="▤"
            title="Énergie cumulée"
            value={`${fmtNum(energieResume.total_kwh, 1)} ${energieResume.unite || "kWh"}`}
            subtitle={`Fenêtre ${heures}h`}
          />
          <MetricCard
            icon="▲"
            title="Pic enregistré"
            value={`${fmtNum(energieResume.peak_kw, 1)} ${energieResume.unite || "kWh"}`}
            subtitle={`${energieResume.nb_mesures} mesure(s)`}
          />
        </div>
      )}

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Série temporelle — {SENSOR_TYPE_LABELS[selectedType] || selectedType}</h3>
            <p>Moyenne horaire sur les dernières {Math.min(heures, 720)} heures</p>
          </div>
          <div className="toolbar">
            {SENSOR_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={selectedType === type ? "chip active" : "chip"}
                onClick={() => setSelectedType(type)}
              >
                {SENSOR_TYPE_LABELS[type]}
              </button>
            ))}
          </div>
        </div>
        {loadingSeries ? (
          <div className="chart-empty">Chargement de la série temporelle…</div>
        ) : (
          <TimeSeriesChart
            points={points}
            unite={series.unite}
            color={CHART_COLORS[selectedType] || "#12aeca"}
          />
        )}
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Taux de disponibilité par arrondissement (Q2)</h3>
            <p>Hors capteurs retirés du dénominateur</p>
          </div>
        </div>
        <BarChart items={dispoBars} unit="%" maxValue={100} />
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Inventaire des capteurs — {SENSOR_TYPE_LABELS[selectedType]}</h3>
            <p>{filteredCapteurs.length} capteur(s) de ce type</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>UUID</th>
                <th>Zone</th>
                <th>Propriétaire</th>
                <th>Coordonnées GPS</th>
                <th>Dernière mesure</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {filteredCapteurs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-cell">
                    Aucun capteur pour ce type.
                  </td>
                </tr>
              ) : (
                filteredCapteurs.map((c) => (
                  <tr key={c.uuid_capteur || c.id}>
                    <td className="mono">{fmtShortId(c.uuid_capteur || c.id)}</td>
                    <td className="strong-cell">{c.nom_zone}</td>
                    <td>{c.proprietaire_nom || "—"}</td>
                    <td className="mono">
                      {fmtNum(c.lat, 4)}, {fmtNum(c.lng, 4)}
                    </td>
                    <td>
                      {c.derniere_valeur != null
                        ? `${fmtNum(c.derniere_valeur, 2)} ${c.unite || ""}`
                        : "—"}
                    </td>
                    <td>
                      <span className={`status-pill ${c.statut}`}>
                        {STATUS_LABELS[c.statut] || c.statut}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
