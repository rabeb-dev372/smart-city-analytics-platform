import { MetricCard } from "../components/MetricCard.jsx";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { fmtNum } from "../utils/format.js";

export function CitizensPage({ citoyens = [], methode = "" }) {
  const top = citoyens[0];
  const avgScore =
    citoyens.length > 0
      ? citoyens.reduce((s, c) => s + Number(c.score_ecologique || 0), 0) / citoyens.length
      : null;
  const totalParticipations = citoyens.reduce((s, c) => s + Number(c.nb_consultations || 0), 0);

  return (
    <>
      <SectionHeader
        title="Citoyens engagés & Empreinte carbone (Q3)"
        description={
          methode ||
          "Classement composite combinant score écologique (50%), consultations citoyennes (30%) et mobilité douce (20%)."
        }
      />

      <div className="metrics-grid">
        <MetricCard
          icon="★"
          title="Citoyens suivis"
          value={String(citoyens.length)}
          subtitle="Profils actifs"
        />
        <MetricCard
          icon="▲"
          title="Leader engagement"
          value={top ? top.nom : "—"}
          change={top ? `Indice : ${fmtNum(top.indice_engagement, 1)} / 100` : ""}
          positive
          subtitle="Top 1"
        />
        <MetricCard
          icon="☘"
          title="Score écologique moyen"
          value={avgScore != null ? `${fmtNum(avgScore, 1)}` : "—"}
          subtitle="Sur 100"
        />
        <MetricCard
          icon="▤"
          title="Participations cumulées"
          value={String(totalParticipations)}
          subtitle="Consultations"
        />
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Classement détaillé</h3>
            <p>Ordonné par indice d'engagement décroissant</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Citoyen</th>
                <th>Arrondissement</th>
                <th>Indice engagement</th>
                <th>Score éco.</th>
                <th>Consultations</th>
                <th>Mobilités préférées</th>
              </tr>
            </thead>
            <tbody>
              {citoyens.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-cell">Aucune donnée citoyenne disponible.</td>
                </tr>
              ) : (
                citoyens.map((c, idx) => (
                  <tr key={c.id_cit}>
                    <td className="mono">{idx + 1}</td>
                    <td className="strong-cell">{c.nom}</td>
                    <td>{c.nom_zone || "—"}</td>
                    <td>
                      <div className="inline-bar">
                        <div className="progress-track" style={{ width: "86px" }}>
                          <div
                            className="progress-fill"
                            style={{ width: `${Math.min(100, Number(c.indice_engagement || 0))}%` }}
                          />
                        </div>
                        <strong>{fmtNum(c.indice_engagement, 1)}</strong>
                      </div>
                    </td>
                    <td>{fmtNum(c.score_ecologique, 0)} / 100</td>
                    <td>{c.nb_consultations}</td>
                    <td>{c.moyens_preferes || "—"}</td>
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
