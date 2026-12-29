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

function toFixedOrBlank(val, digits = 2) {
  if (val == null || val === "" || Number.isNaN(Number(val))) return "";
  return Number(val).toFixed(digits);
}

function appendBlock(rows, title, headers, bodyRows) {
  rows.push([`=== ${title} ===`]);
  rows.push(headers);
  if (bodyRows.length === 0) {
    rows.push(["Aucune donnée"]);
  } else {
    rows.push(...bodyRows);
  }
  rows.push([]);
}

export function ReportsPage({
  kpi,
  disponibilite = [],
  pollution = [],
  citoyens = [],
  predictivesValidees = null,
  trajets = [],
  energieResume = null,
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
    const rows = [];

    appendBlock(
      rows,
      "MÉTADONNÉES",
      ["Paramètre", "Valeur"],
      [
        ["Généré le (ISO)", report.genere_le],
        ["Fuseau horaire", "Africa/Tunis"],
        ["Fenêtre d'analyse (h)", heures],
      ]
    );

    appendBlock(
      rows,
      "1. KPI GLOBAUX",
      ["Indicateur", "Valeur", "Unité", "Contexte"],
      [
        ["Zones couvertes", kpi?.nb_zones ?? "", "zones", ""],
        [
          "Disponibilité réseau",
          toFixedOrBlank(kpi?.taux_disponibilite_pct, 2),
          "%",
          `${kpi?.capteurs_operationnels ?? 0}/${kpi?.total_capteurs ?? 0} actifs frais`,
        ],
        [
          "PM2.5 moyen",
          toFixedOrBlank(kpi?.pm25_moyen, 2),
          kpi?.air_unite || "µg/m3",
          `Pic: ${toFixedOrBlank(kpi?.pm25_pic, 2)} ${kpi?.air_unite || "µg/m3"}`,
        ],
        [
          "Interventions prédictives (mois)",
          predictivesValidees?.nb_interventions ?? "",
          "interventions",
          `${toFixedOrBlank(predictivesValidees?.economie_co2_totale, 2)} kg CO2 évités`,
        ],
      ]
    );

    if (energieResume) {
      appendBlock(
        rows,
        "2. ÉNERGIE",
        ["Compteurs", "Fenêtre (h)", "Mesures", "Cumul_kWh", "Pic_kWh"],
        [
          [
            energieResume.nb_capteurs ?? "",
            heures,
            energieResume.nb_mesures ?? "",
            toFixedOrBlank(energieResume.cumul_kwh, 2),
            toFixedOrBlank(energieResume.pic_kwh, 2),
          ],
        ]
      );
    }

    appendBlock(
      rows,
      "3. QUALITÉ DE L'AIR (Q1)",
      ["Zone", "Moyenne", "Pic", "Unité", "Nb_Mesures", "Niveau", "Recommandation"],
      report.zones.map((z) => [
        z.nom_zone,
        toFixedOrBlank(z.moyenne_pollution, 2),
        toFixedOrBlank(z.pic_pollution, 2),
        z.unite || kpi?.air_unite || "µg/m3",
        z.nb_mesures ?? 0,
        z.niveau_qualite,
        z.recommandation,
      ])
    );

    appendBlock(
      rows,
      "4. DISPONIBILITÉ (Q2)",
      ["Zone", "Taux_Pct", "Actifs", "Total", "Maintenance", "Hors_Ligne", "Retirés"],
      disponibilite.map((z) => [
        z.nom_zone,
        toFixedOrBlank(z.taux_disponibilite_pct, 1),
        z.capteurs_actifs ?? 0,
        z.total_capteurs ?? 0,
        z.capteurs_maintenance ?? 0,
        z.capteurs_hors_ligne ?? 0,
        z.capteurs_retires ?? 0,
      ])
    );

    appendBlock(
      rows,
      "5. CITOYENS (Q3)",
      ["Rang", "Citoyen", "Indice_Engagement", "Score_Écologique", "Moyens_Préférés"],
      citoyens.map((c, idx) => [
        idx + 1,
        c.nom,
        toFixedOrBlank(c.indice_engagement, 2),
        c.score_ecologique ?? "",
        c.moyens_preferes || "",
      ])
    );

    appendBlock(
      rows,
      "6. TRAJETS (Q5)",
      ["Véhicule", "Départ", "Arrivée", "CO2_Évité_kg", "Durée_min", "Date_Départ"],
      trajets.map((t) => [
        t.imm,
        t.zone_depart || "?",
        t.zone_arrivee || "?",
        toFixedOrBlank(t.economie_co2, 2),
        t.duree_min ?? "",
        t.date_depart || "",
      ])
    );

    downloadCsv(`neo-sousse-2030-rapport-${heures}h.csv`, rows);
  };

  const exportJson = () => {
    downloadTextFile(
      "neo-sousse-2030-rapport-air.json",
      JSON.stringify(
        {
          ...report,
          energie: energieResume,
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
      ...(energieResume
        ? [
            `- **Énergie cumulée** : ${toFixedOrBlank(energieResume.cumul_kwh, 2)} kWh (pic ${toFixedOrBlank(energieResume.pic_kwh, 2)} kWh, ${energieResume.nb_mesures ?? 0} mesures)`,
          ]
        : []),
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
          
            <h3>Exports consolidés </h3>
         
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
                      Aucune donnée qualité de l&apos;air sur les dernières {heures}h.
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
