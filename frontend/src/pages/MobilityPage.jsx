import { useEffect, useState } from "react";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { fetchTopTrajetsCo2 } from "../services/api.js";
import { fmtNum } from "../utils/format.js";

export function MobilityPage({ initialTrajets = [], vehicules = [] }) {
  const [onlyAuto, setOnlyAuto] = useState(true);
  const [trajets, setTrajets] = useState(initialTrajets);

  useEffect(() => {
    setTrajets(initialTrajets);
  }, [initialTrajets]);

  const handleToggle = async (checked) => {
    setOnlyAuto(checked);
    try {
      const res = await fetchTopTrajetsCo2(20, checked);
      setTrajets(res.items || []);
    } catch {
      // ignorer
    }
  };

  return (
    <>
      <SectionHeader
        title="Véhicules autonomes & Réduction CO₂ (Q5)"
        description="Classement des trajets les plus économes en CO₂ et état temps réel de la flotte municipale."
        right={
          <label className="toggle-inline">
            <input
              type="checkbox"
              checked={onlyAuto}
              onChange={(e) => handleToggle(e.target.checked)}
            />
            Véhicules autonomes uniquement
          </label>
        }
      />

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
                  <td colSpan="7" className="empty-cell">Aucun trajet trouvé.</td>
                </tr>
              ) : (
                trajets.map((t) => (
                  <tr key={t.id_trajet}>
                    <td className="mono">#{t.rang_co2}</td>
                    <td className="strong-cell mono">{t.imm}</td>
                    <td>{t.type_v} · {t.energie}</td>
                    <td>{t.zone_depart || "?"} → {t.zone_arrivee || "?"}</td>
                    <td className="mono">{t.date_depart} {String(t.heure_depart || "").slice(0, 5)}</td>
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
            <h3>Flotte municipale & dernière position GPS</h3>
            <p>Suivi en temps réel issu de la vue v_vehicules_derniere_position</p>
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
                <th>Dernière position</th>
              </tr>
            </thead>
            <tbody>
              {vehicules.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-cell">Aucun véhicule trouvé.</td>
                </tr>
              ) : (
                vehicules.map((v) => (
                  <tr key={v.imm}>
                    <td className="strong-cell mono">{v.imm}</td>
                    <td>
                      {v.type_v}{" "}
                      {v.est_autonome && <span className="status-pill ia">Autonome</span>}
                    </td>
                    <td>{v.energie}</td>
                    <td>{v.nb_trajets}</td>
                    <td>{fmtNum(v.economie_co2_totale, 2)} kg</td>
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
