import { useMemo, useState } from "react";
import { SectionHeader } from "../components/SectionHeader.jsx";
import {
  downloadCsv,
  downloadTextFile,
  fmtNum,
  niveauQualite,
  pollutionBadgeClass,
  recommandationAir,
} from "../utils/format.js";

export function ReportsPage({
  kpi,
  disponibilite = [],
  pollution = [],
  citoyens = [],
  predictivesValidees = null,
  trajets = [],
  heures = 24,
}) {
  const [showPreview, setShowPreview] = useState(true);

  const report = useMemo(() => {
    const zones = pollution.map((z) => {
      const niveau = niveauQualite(z.moyenne_pollution);
      return {
        ...z,
        niveau_qualite: niveau,
        recommandation: recommandationAir(niveau, Boolean(z.alerte_qualite_donnee)),
      };
    });
    const nbAlertes = zones.filter(
      (z) => z.niveau_qualite === "Dégradé" || z.niveau_qualite === "Alerte"
    ).length;
    return {
      titre: "Rapport de qualité de l'air & synthèse — Neo-Sousse 2030",
      genere_le: new Date().toISOString(),
      fenetre_heures: heures,
      synthese: {
        nb_zones_couvertes: zones.length,
        moyenne_ville_pm25: kpi?.pm25_moyen != null ? Number(kpi.pm25_moyen.toFixed(2)) : null,
        zone_la_plus_polluee: zones[0]?.nom_zone || null,
        nb_zones_degradees_ou_alerte: nbAlertes,
        taux_disponibilite_pct:
          kpi?.taux_disponibilite_pct != null
            ? Number(kpi.taux_disponibilite_pct.toFixed(2))
            : null,
      },
      zones,
    };
  }, [pollution, kpi, heures]);

  const exportCsv = () => {
    const rows = [
      ["Section", "Indicateur / Nom", "Valeur 1", "Valeur 2", "Détail"],
      ["KPI", "Zones", kpi?.nb_zones ?? "", "", ""],
      [
        "KPI",
        "Disponibilité (%)",
        kpi?.taux_disponibilite_pct != null ? kpi.taux_disponibilite_pct.toFixed(2) : "",
        `${kpi?.capteurs_operationnels ?? 0}/${kpi?.total_capteurs ?? 0}`,
        `Fraîcheur ${heures}h`,
      ],
      [
        "KPI",
        "PM2.5 moyen",
        kpi?.pm25_moyen != null ? kpi.pm25_moyen.toFixed(2) : "",
        kpi?.pm25_pic != null ? kpi.pm25_pic.toFixed(2) : "",
        kpi?.air_unite || "µg/m3",
      ],
      [
        "KPI",
        "Interventions prédictives (mois)",
        predictivesValidees?.nb_interventions ?? "",
        predictivesValidees?.economie_co2_totale ?? "",
        "kg CO2 évités",
      ],
      ...report.zones.map((z) => [
        "Pollution Q1",
        z.nom_zone,
        z.moyenne_pollution,
        z.pic_pollution,
        `${z.niveau_qualite} (${z.nb_mesures} mesures)`,
      ]),
      ...disponibilite.map((z) => [
        "Disponibilité Q2",
        z.nom_zone,
        `${z.taux_disponibilite_pct}%`,
        `${z.capteurs_actifs}/${z.total_capteurs}`,
        `Maint: ${z.capteurs_maintenance}, Hors ligne: ${z.capteurs_hors_ligne}, Retirés: ${z.capteurs_retires}`,
      ]),
      ...citoyens.map((c) => [
        "Citoyens Q3",
        c.nom,
        c.indice_engagement,
        c.score_ecologique,
        c.moyens_preferes || "",
      ]),
      ...trajets.map((t) => [
        "Trajets Q5",
        `${t.imm} (${t.zone_depart || "?"} -> ${t.zone_arrivee || "?"})`,
        t.economie_co2,
        `${t.duree_min} min`,
        t.date_depart,
      ]),
    ];
    downloadCsv("neo-sousse-2030-rapport.csv", rows);
  };

  const exportJson = () => {
    downloadTextFile(
      "neo-sousse-2030-rapport-air.json",
      JSON.stringify(
        {
          ...report,
          disponibilite,
          citoyens,
          interventions_predictives_mois: predictivesValidees,
          trajets,
        },
        null,
        2
      ),
      "application/json;charset=utf-8;"
    );
  };

  const exportMarkdown = () => {
    const s = report.synthese;
    const lines = [
      `# ${report.titre}`,
      "",
      `- **Généré le** : \`${report.genere_le}\``,
      `- **Fenêtre d'analyse** : dernières ${report.fenetre_heures} heures`,
      `- **Zones couvertes (Q1)** : ${s.nb_zones_couvertes}`,
      `- **Moyenne urbaine (PM2.5)** : ${s.moyenne_ville_pm25 ?? "—"} ${kpi?.air_unite || "µg/m3"}`,
      `- **Zone la plus exposée** : ${s.zone_la_plus_polluee || "Aucune"}`,
      `- **Taux de disponibilité global (Q2)** : ${s.taux_disponibilite_pct ?? "—"} %`,
      "",
      "## Qualité de l'air par zone (Q1)",
      "",
      "| Zone | Moyenne | Pic | Mesures | Niveau | Recommandation |",
      "| --- | ---: | ---: | ---: | --- | --- |",
      ...report.zones.map(
        (z) =>
          `| ${z.nom_zone} | ${z.moyenne_pollution} ${z.unite} | ${z.pic_pollution} | ${z.nb_mesures} | ${z.niveau_qualite} | ${z.recommandation} |`
      ),
    ];
    downloadTextFile(
      "neo-sousse-2030-rapport-air.md",
      lines.join("\n") + "\n",
      "text/markdown;charset=utf-8;"
    );
  };

  return (
    <>
      <SectionHeader
        title="Rapports & Export analytique"
        description="Générés directement côté navigateur à partir des réponses réelles de l'API (CSV, JSON, Markdown)."
      />

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Exports consolidés (données réelles Q1–Q5)</h3>
            <p>
              Le backend actuel ne dispose pas d'endpoint <code>/rapports/air</code> : le rapport
              est assemblé en direct à partir des endpoints actifs.
            </p>
          </div>
          <div className="report-actions">
            <button type="button" className="secondary-button" onClick={exportCsv}>
              ↓ Export CSV
            </button>
            <button type="button" className="secondary-button" onClick={exportJson}>
              ↓ Export JSON
            </button>
            <button type="button" className="primary-button" onClick={exportMarkdown}>
              ↓ Export Markdown
            </button>
          </div>
        </div>
        <button
          type="button"
          className="text-button"
          onClick={() => setShowPreview((v) => !v)}
        >
          {showPreview ? "Masquer l'aperçu du rapport air" : "Afficher l'aperçu du rapport air"}
        </button>
      </div>

      {showPreview && (
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>{report.titre}</h3>
              <p>
                Moyenne ville :{" "}
                <strong>
                  {fmtNum(report.synthese.moyenne_ville_pm25, 2)} {kpi?.air_unite || "µg/m3"}
                </strong>{" "}
                · Zone critique :{" "}
                <strong>{report.synthese.zone_la_plus_polluee || "—"}</strong> · Zones dégradées /
                alerte : <strong>{report.synthese.nb_zones_degradees_ou_alerte}</strong>
              </p>
            </div>
            <span className="period-label">Fenêtre {heures}h</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Moyenne</th>
                  <th>Pic</th>
                  <th>Mesures</th>
                  <th>Niveau</th>
                  <th>Recommandation</th>
                </tr>
              </thead>
              <tbody>
                {report.zones.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-cell">
                      Aucune donnée qualité de l'air sur les dernières {heures}h.
                    </td>
                  </tr>
                ) : (
                  report.zones.map((z) => (
                    <tr key={z.id_zone}>
                      <td className="strong-cell">{z.nom_zone}</td>
                      <td>
                        {fmtNum(z.moyenne_pollution, 2)} {z.unite}
                      </td>
                      <td>
                        {fmtNum(z.pic_pollution, 2)} {z.unite}
                      </td>
                      <td>{z.nb_mesures}</td>
                      <td>
                        <span className={`status-pill ${pollutionBadgeClass(z.niveau_qualite)}`}>
                          {z.niveau_qualite}
                        </span>
                      </td>
                      <td>{z.recommandation}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
