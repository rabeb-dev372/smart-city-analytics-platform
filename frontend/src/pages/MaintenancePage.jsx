import { useEffect, useState } from "react";
import { MetricCard } from "../components/MetricCard.jsx";
import { SectionHeader } from "../components/SectionHeader.jsx";
import {
  fetchInterventions,
  fetchInterventionsPredictivesMois,
} from "../services/api.js";
import {
  fmtNum,
  NATURE_LABELS,
  SENSOR_TYPE_LABELS,
  STATUS_LABELS,
} from "../utils/format.js";

export function MaintenancePage({ initialPredictives = null, initialList = [] }) {
  const [inclureEnCours, setInclureEnCours] = useState(false);
  const [predictives, setPredictives] = useState(initialPredictives);
  const [items, setItems] = useState(initialList);
  const [natureFilter, setNatureFilter] = useState("ALL");

  useEffect(() => {
    setPredictives(initialPredictives);
  }, [initialPredictives]);

  useEffect(() => {
    setItems(initialList);
  }, [initialList]);

  const handleToggle = async (checked) => {
    setInclureEnCours(checked);
    try {
      const res = await fetchInterventionsPredictivesMois(checked);
      setPredictives(res.summary);
    } catch {
      // garder l'état précédent
    }
  };

  const handleNatureChange = async (value) => {
    setNatureFilter(value);
    try {
      const res = await fetchInterventions({
        nature: value === "ALL" ? undefined : value,
        limite: 100,
      });
      setItems(res.items || []);
    } catch {
      // garder l'état précédent
    }
  };

  return (
    <>
      <SectionHeader
        title="Maintenance & Interventions IA (Q4)"
        description="Suivi des interventions prédictives, validation IA et contrôle des binômes intervenant/valideur distincts."
        right={
          <label className="toggle-inline">
            <input
              type="checkbox"
              checked={inclureEnCours}
              onChange={(e) => handleToggle(e.target.checked)}
            />
            Inclure les interventions en cours
          </label>
        }
      />

      <div className="metrics-grid">
        <MetricCard
          icon="⚒"
          title="Interventions prédictives"
          value={predictives ? String(predictives.nb_interventions) : "—"}
          change={predictives ? `Mois : ${predictives.mois}` : "En attente API"}
          subtitle="Q4"
        />
        <MetricCard
          icon="☘"
          title="Économie CO₂ totale"
          value={predictives ? `${fmtNum(predictives.economie_co2_totale, 2)} kg` : "—"}
          change={predictives ? `Moy. ${fmtNum(predictives.economie_co2_moyenne, 2)} kg / int.` : ""}
          positive
          subtitle="Impact"
        />
        <MetricCard
          icon="◷"
          title="Coût cumulé"
          value={predictives ? `${fmtNum(predictives.cout_total, 2)} TND` : "—"}
          change={predictives ? `${predictives.duree_totale_min} min totales` : ""}
          subtitle="Budget"
        />
        <MetricCard
          icon="✦"
          title="Validées par l'IA"
          value={predictives ? String(predictives.nb_validation_ia) : "—"}
          change="Supervision IA active"
          positive
          subtitle="Validation"
        />
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Historique des interventions</h3>
            <p>Chaque intervention validée garantit 1 intervenant et 1 valideur distincts (trigger PostgreSQL).</p>
          </div>
          <div className="toolbar">
            <select value={natureFilter} onChange={(e) => handleNatureChange(e.target.value)}>
              <option value="ALL">Toutes les natures</option>
              <option value="predictive">Prédictive</option>
              <option value="corrective">Corrective</option>
              <option value="curative">Curative</option>
            </select>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Zone / Capteur</th>
                <th>Nature</th>
                <th>Coût (TND)</th>
                <th>CO₂ (kg)</th>
                <th>IA</th>
                <th>Intervenant(s)</th>
                <th>Valideur(s)</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan="9" className="empty-cell">Aucune intervention trouvée.</td>
                </tr>
              ) : (
                items.map((it) => (
                  <tr key={it.id_inv}>
                    <td className="mono">{it.date_inv}</td>
                    <td>
                      <strong className="strong-cell">{it.nom_zone}</strong>
                      <div className="muted-note">{SENSOR_TYPE_LABELS[it.type_cap] || it.type_cap}</div>
                    </td>
                    <td>{NATURE_LABELS[it.nature] || it.nature}</td>
                    <td>{fmtNum(it.cout, 2)}</td>
                    <td>{fmtNum(it.impact_co2, 2)}</td>
                    <td>
                      {it.validation_ia ? (
                        <span className="status-pill ia">IA ✓</span>
                      ) : (
                        <span className="status-pill retire">Non</span>
                      )}
                    </td>
                    <td>{it.intervenants || "—"}</td>
                    <td>{it.valideurs || "—"}</td>
                    <td>
                      <span className={`status-pill ${it.statut}`}>
                        {STATUS_LABELS[it.statut] || it.statut}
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
