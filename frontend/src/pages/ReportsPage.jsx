import { useState } from "react";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { fetchRapportAir } from "../services/api.js";
import { downloadCsv, fmtNum, pollutionBadgeClass } from "../utils/format.js";

export function ReportsPage({ data, heures = 24 }) {
  const [rapport, setRapport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const handleGenerate = async (sauvegarder = false) => {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetchRapportAir(heures, sauvegarder);
      setRapport(res);
      if (sauvegarder && res.fichiers_generes) {
        setMessage("Rapport sauvegardé côté serveur (JSON, CSV et Markdown dans backend/reports/).");
      }
    } catch (err) {
      setMessage(`Erreur : ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const exportConsolidatedCsv = () => {
    const rows = [
      ["Section", "Indicateur / Nom", "Valeur 1", "Valeur 2", "Détail"],
      ["KPI", "Zones", data.kpi?.nb_zones ?? "", "", ""],
      ["KPI", "Disponibilité (%)", data.kpi?.taux_disponibilite_pct ?? "", "", "Hors retirés"],
      ["KPI", "PM2.5 moyen (µg/m3)", data.kpi?.pm25_moyen ?? "", data.kpi?.pm25_pic ?? "", `Fenêtre ${heures}h`],
      ["KPI", "Interventions prédictives (mois)", data.kpi?.nb_predictives_mois ?? "", data.kpi?.co2_evite_predictives ?? "", "kg CO2 évités"],
      ...((data.pollution || []).map((z) => [
        "Pollution Q1",
        z.nom_zone,
        z.moyenne_pollution,
        z.pic_pollution,
        `${z.niveau_qualite} (${z.nb_mesures} mesures)`,
      ])),
      ...((data.disponibilite || []).map((z) => [
        "Disponibilité Q2",
        z.nom_zone,
        `${z.taux_disponibilite_pct}%`,
        `${z.capteurs_actifs}/${z.total_parc_actif}`,
        `Retirés: ${z.capteurs_retires}`,
      ])),
      ...((data.citoyens || []).map((c) => [
        "Citoyens Q3",
        c.nom,
        c.indice_engagement,
        c.score_ecologique,
        c.moyens_preferes || "",
      ])),
      ...((data.trajets || []).map((t) => [
        "Trajets Q5",
        `${t.imm} (${t.zone_depart} -> ${t.zone_arrivee})`,
        t.economie_co2,
        `${t.duree_min} min`,
        t.date_depart,
      ])),
    ];
    downloadCsv("neo-sousse-2030-rapport.csv", rows);
  };

  return (
    <>
      <SectionHeader
        title="Rapports & Export analytique"
        description="Génération en direct du rapport quotidien de qualité de l'air et export CSV consolidé des données réelles."
      />

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Actions de reporting</h3>
            <p>Toutes les données exportées proviennent directement de PostgreSQL (aucune donnée factice).</p>
          </div>
          <div className="report-actions">
            <button type="button" className="secondary-button" onClick={exportConsolidatedCsv}>
              ↓ Export CSV consolidé
            </button>
            <button
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() => handleGenerate(false)}
            >
              {busy ? "Génération…" : "Aperçu rapport air (24h)"}
            </button>
            <button
              type="button"
              className="primary-button"
              disabled={busy}
              onClick={() => handleGenerate(true)}
            >
              Générer & sauvegarder (JSON/CSV/MD)
            </button>
          </div>
        </div>
        {message && <p className={message.startsWith("Erreur") ? "change negative" : "success-message"}>{message}</p>}
      </div>

      {rapport && (
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>{rapport.titre}</h3>
              <p>
                Moyenne ville : <strong>{fmtNum(rapport.synthese?.moyenne_ville_pm25, 2)} µg/m³</strong> ·
                Zone critique : <strong>{rapport.synthese?.zone_la_plus_polluee || "—"}</strong> ·
                Capteurs à vérifier : <strong>{rapport.synthese?.nb_capteurs_air_a_verifier ?? 0}</strong>
              </p>
            </div>
            <span className="period-label">{String(rapport.genere_le || "").slice(0, 19).replace("T", " ")}</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Moyenne</th>
                  <th>Min / Pic</th>
                  <th>Niveau</th>
                  <th>Recommandation</th>
                </tr>
              </thead>
              <tbody>
                {(rapport.zones || []).map((z) => (
                  <tr key={z.id_zone}>
                    <td className="strong-cell">{z.nom_zone}</td>
                    <td>{fmtNum(z.moyenne_pollution, 2)} {z.unite}</td>
                    <td>{fmtNum(z.min_pollution, 2)} / {fmtNum(z.pic_pollution, 2)}</td>
                    <td>
                      <span className={`status-pill ${pollutionBadgeClass(z.niveau_qualite)}`}>
                        {z.niveau_qualite}
                      </span>
                    </td>
                    <td>{z.recommandation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
