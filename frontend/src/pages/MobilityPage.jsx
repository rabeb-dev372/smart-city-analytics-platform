import { useEffect, useState } from "react";
import { MetricCard } from "../components/MetricCard.jsx";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { fetchTopTrajetsCo2 } from "../services/api.js";
import { fmtNum } from "../utils/format.js";

export function MobilityPage({ initialTrajets = [], vehicules = [] }) {
  const [onlyAuto, setOnlyAuto] = useState(true);
  const [limite, setLimite] = useState(20);
  const [trajets, setTrajets] = useState(() =>
    initialTrajets.filter((t) => {
      const type = String(t?.type_v ?? "").toLowerCase();
      const energy = String(t?.energie ?? "").toLowerCase();
      return type.includes("autonome") || energy.includes("autonome");
    })
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchTopTrajetsCo2(limite, onlyAuto)
      .then((res) => {
        if (!cancelled) setTrajets(Array.isArray(res?.items) ? res.items : []);
      })
      .catch(() => {
        // garder la liste précédente
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [onlyAuto, limite]);

  const totalCo2 = trajets.reduce((s, t) => s + Number(t.economie_co2 || 0), 0);
  const totalDuree = trajets.reduce((s, t) => s + Number(t.duree_min || 0), 0);
  const maxCo2 =
    trajets.length > 0 ? Math.max(...trajets.map((t) => Number(t.economie_co2 || 0))) : null;

  const displayedVehicles = onlyAuto
    ? vehicules.filter((v) => v.est_autonome)
    : vehicules;

  return (
    <>
      <SectionHeader
        title="Véhicules autonomes & Réduction CO₂ (Q5)"
        description="Classement des trajets (GET /trajets/autonomes/top-co2) et dernières positions GPS de la flotte (GET /trajets/vehicules)."
        right={
          <div className="toolbar">
            <select value={limite} onChange={(e) => setLimite(Number(e.target.value))}>
              <option value={10}>Top 10</option>
              <option value={20}>Top 20</option>
              <option value={50}>Top 50</option>
              <option value={100}>Top 100</option>
            </select>
            <label className="toggle-inline">
              <input
                type="checkbox"
                checked={onlyAuto}
                onChange={(e) => setOnlyAuto(e.target.checked)}
              />
              Véhicules autonomes uniquement
            </label>
          </div>
        }
      />

      <div className="metrics-grid">
        <MetricCard
          icon="⇄"
          title="Trajets analysés"
          value={String(trajets.length)}
          subtitle={loading ? "Actualisation…" : onlyAuto ? "Autonomes" : "Tous véhicules"}
        />
        <MetricCard
          icon="☘"
          title="CO₂ total évité"
          value={`${fmtNum(totalCo2, 2)} kg`}
          positive
          subtitle="Sur la sélection"
        />
        <MetricCard
          icon="▲"
          title="Meilleur trajet"
          value={maxCo2 != null ? `${fmtNum(maxCo2, 2)} kg` : "—"}
          positive
          subtitle="Record CO₂"
        />
        <MetricCard
          icon="◷"
          title="Durée cumulée"
          value={`${totalDuree} min`}
          change={`${displayedVehicles.length} véhicule(s)`}
          subtitle="Flotte"
        />
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Top trajets par économie de CO₂ (Q5)</h3>
            <p>Classement avec rang dense (DENSE_RANK)</p>
          </div>
          <span className="period-label">{trajets.length} trajet(s)</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Rang</th>
                <th>Véhicule</th>
                <th>Type / Énergie</th>
                <th>Départ → Arrivée</th>
                <th>Date</th>
                <th>Durée</th>
                <th>CO₂ évité</th>
              </tr>
            </thead>
            <tbody>
              {trajets.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-cell">
                    Aucun trajet trouvé pour ce filtre.
                  </td>
                </tr>
              ) : (
                trajets.map((t) => (
                  <tr key={t.id_trajet}>
                    <td className="mono">#{t.rang_co2}</td>
                    <td className="strong-cell mono">{t.imm}</td>
                    <td>
                      {t.type_v} · {t.energie}
                    </td>
                    <td>
                      {t.zone_depart || "?"} → {t.zone_arrivee || "?"}
                    </td>
                    <td className="mono">
                      {t.date_depart} {String(t.heure_depart || "").slice(0, 5)}
                    </td>
                    <td>{t.duree_min} min</td>
                    <td className="strong-cell positive">{fmtNum(t.economie_co2, 2)} kg</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Flotte municipale &amp; dernière position GPS</h3>
            <p>Données temps réel issues de public.vehicule et public.position</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Immatriculation</th>
                <th>Type</th>
                <th>Énergie</th>
                <th>Trajets</th>
                <th>CO₂ cumulé</th>
                <th>Vitesse</th>
                <th>Dernière position GPS</th>
              </tr>
            </thead>
            <tbody>
              {displayedVehicles.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-cell">
                    Aucun véhicule trouvé.
                  </td>
                </tr>
              ) : (
                displayedVehicles.map((v) => (
                  <tr key={v.imm}>
                    <td className="strong-cell mono">{v.imm}</td>
                    <td>
                      {v.type_v}{" "}
                      {v.est_autonome && <span className="status-pill ia">Autonome</span>}
                    </td>
                    <td>{v.energie}</td>
                    <td>{v.nb_trajets}</td>
                    <td className="strong-cell positive">
                      {fmtNum(v.economie_co2_totale, 2)} kg
                    </td>
                    <td>{v.vitesse != null ? `${fmtNum(v.vitesse, 0)} km/h` : "—"}</td>
                    <td className="mono">
                      {v.lat != null && v.lng != null
                        ? `${fmtNum(v.lat, 4)}, ${fmtNum(v.lng, 4)}`
                        : "—"}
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
