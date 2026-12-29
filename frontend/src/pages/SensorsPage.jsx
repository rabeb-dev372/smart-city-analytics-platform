import { useEffect, useMemo, useState } from "react";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { TimeSeriesChart } from "../components/TimeSeriesChart.jsx";
import { fetchMesuresSeries } from "../services/api.js";
import {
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

export function SensorsPage({ capteurs = [], disponibilite = [], heures = 24 }) {
  const [selectedType, setSelectedType] = useState("qualite_air");
  const [series, setSeries] = useState({ items: [], unite: "" });
  const [loadingSeries, setLoadingSeries] = useState(false);
  const [seriesError, setSeriesError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingSeries(true);
    setSeriesError(null);

    fetchMesuresSeries(selectedType, heures)
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        setSeries({ items, unite: res?.unite || "" });
      })
      .catch((err) => {
        if (cancelled) return;
        setSeries({ items: [], unite: "" });
        setSeriesError(err?.message || "Série temporelle indisponible");
      })
      .finally(() => {
        if (!cancelled) setLoadingSeries(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedType, heures]);

  const filteredCapteurs = useMemo(
    () => capteurs.filter((c) => (c.type_cap || "").toLowerCase() === selectedType),
    [capteurs, selectedType]
  );

  const activeColor = CHART_COLORS[selectedType] || "#12aeca";

  return (
    <>
      <SectionHeader
        title="Capteurs & Télémétrie"
        description="Suivi des séries de mesures par type de capteur et état du réseau."
      />

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Séries temporelles</h3>
            <p>Fenêtre : {heures}h</p>
          </div>
          <div className="toolbar">
            {SENSOR_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={selectedType === type ? "chip active" : "chip"}
                onClick={() => setSelectedType(type)}
              >
                {SENSOR_TYPE_LABELS?.[type] || type}
              </button>
            ))}
          </div>
        </div>

        {loadingSeries ? (
          <p className="muted">Chargement des mesures…</p>
        ) : seriesError ? (
          <p className="muted">Série indisponible ({seriesError}).</p>
        ) : series.items.length === 0 ? (
          <p className="muted">Aucune mesure disponible pour ce type.</p>
        ) : (
          <TimeSeriesChart
            items={series.items}
            unite={series.unite}
            color={activeColor}
          />
        )}
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Inventaire des capteurs ({filteredCapteurs.length})</h3>
            <p>Disponibilité zones : {disponibilite.length} entrées</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Zone</th>
                <th>Dernière valeur</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {filteredCapteurs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="empty-cell">
                    Aucun capteur pour ce filtre.
                  </td>
                </tr>
              ) : (
                filteredCapteurs.map((c) => {
                  const id = c.id ?? c.id_cap;
                  const statut = c.statut || "";
                  return (
                    <tr key={id}>
                      <td className="mono">{fmtShortId ? fmtShortId(id) : id}</td>
                      <td>{SENSOR_TYPE_LABELS?.[c.type_cap] || c.type_cap || "—"}</td>
                      <td>{c.nom_zone || c.id_zone || "—"}</td>
                      <td>
                        {c.derniere_valeur != null
                          ? `${fmtNum(c.derniere_valeur, 1)} ${c.unite || ""}`.trim()
                          : "—"}
                      </td>
                      <td>{STATUS_LABELS?.[statut] || statut || "—"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
