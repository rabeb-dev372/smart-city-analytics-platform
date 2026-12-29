import { useEffect, useState } from "react";
import { BarChart } from "../components/BarChart.jsx";
import { MetricCard } from "../components/MetricCard.jsx";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { fetchInterventions } from "../services/api.js";
import {
  fmtNum,
  NATURE_LABELS,
  SENSOR_TYPE_LABELS,
  STATUS_LABELS,
} from "../utils/format.js";

export function MaintenancePage({
  predictivesValidees = null,
  predictivesInclEnCours = null,
  initialList = [],
}) {
  const [inclureEnCours, setInclureEnCours] = useState(false);
  const [items, setItems] = useState(initialList);
  const [natureFilter, setNatureFilter] = useState("ALL");

  useEffect(() => {
    setItems(initialList);
  }, [initialList]);

  const active = inclureEnCours ? predictivesInclEnCours : predictivesValidees;
  const val = predictivesValidees;
  const all = predictivesInclEnCours;

  const comparisonBars =
    val && all
      ? [
          {
            label: "Validées uniquement",
            value: Number(val.economie_co2_totale || 0),
            color: "#16a085",
            sublabel: `${val.nb_interventions} int. · ${fmtNum(val.cout_total, 2)} TND`,
          },
          {
            label: "Validées + En cours",
            value: Number(all.economie_co2_totale || 0),
            color: "#12aeca",
            sublabel: `${all.nb_interventions} int. · ${fmtNum(all.cout_total, 2)} TND`,
          },
        ]
      : [];

  const handleNatureChange = async (value) => {
    setNatureFilter(value);
    try {
      const res = await fetchInterventions({
        nature: value === "ALL" ? undefined : value,
        limite: 100,
      });
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // garder l'état précédent
    }
  };

  return (
    <>
      <SectionHeader
        title="Maintenance & Interventions IA (Q4)"
        description="Bilan mensuel prédictif et historique complet avec binômes intervenant/valideur issus de PostgreSQL."
        right={
          <label className="toggle-inline">
            <input
              type="checkbox"
              checked={inclureEnCours}
              onChange={(e) => setInclureEnCours(e.target.checked)}
            />
            Inclure les interventions en cours
          </label>
        }
      />

      <div className="metrics-grid">
        <MetricCard
          icon="⚒"
          title="Interventions prédictives"
          value={active ? String(active.nb_interventions) : "—"}
          change={active ? `Mois : ${active.mois}` : "En attente API"}
          subtitle={inclureEnCours ? "Validées + en cours" : "Validées"}
        />
        <MetricCard
          icon="☘"
          title="Économie CO₂ totale"
          value={active ? `${fmtNum(active.economie_co2_totale, 2)} kg` : "—"}
          change={active ? `Moy. ${fmtNum(active.economie_co2_moyenne, 2)} kg / int.` : ""}
          positive
          subtitle="Impact"
        />
        <MetricCard
          icon="◷"
          title="Coût cumulé"
          value={active ? `${fmtNum(active.cout_total, 2)} TND` : "—"}
          change={active ? `${active.duree_totale_min} min totales` : ""}
          subtitle="Budget"
        />
        <MetricCard
          icon="✦"
          title="Validées par l'IA"
          value={active ? String(active.nb_validation_ia) : "—"}
          change="Supervision IA"
          positive
          subtitle="Validation"
        />
      </div>

      {comparisonBars.length > 0 && (
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Comparaison impact CO₂ (Validées vs Validées + En cours)</h3>
              <p>GET /interventions/predictives/mois</p>
            </div>
          </div>
          <BarChart items={comparisonBars} unit="kg CO₂" />
        </div>
      )}

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Historique détaillé des interventions</h3>
            <p>GET /interventions — intervenants et valideurs issus des tables intervenir / valider</p>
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
                  <td colSpan="9" className="empty-cell">
                    Aucune intervention trouvée.
                  </td>
                </tr>
              ) : (
                items.map((it) => (
                  <tr key={it.id_inv}>
                    <td className="mono">{it.date_inv}</td>
                    <td>
                      <strong className="strong-cell">{it.nom_zone}</strong>
                      <div className="sub-meta">{SENSOR_TYPE_LABELS[it.type_cap] || it.type_cap}</div>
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
