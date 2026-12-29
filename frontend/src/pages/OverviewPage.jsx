import { MetricCard } from "../components/MetricCard.jsx";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { TimeSeriesChart } from "../components/TimeSeriesChart.jsx";
import {
  fmtNum,
  pollutionBadgeClass,
  SENSOR_TYPE_LABELS,
} from "../utils/format.js";

function toChartPoints(items) {
  return (items || []).map((it) => {
    const dt = it.horodatage ? new Date(it.horodatage) : null;
    const label = dt && !Number.isNaN(dt.getTime())
      ? `${String(dt.getHours()).padStart(2, "0")}:00`
      : String(it.horodatage || "").slice(11, 16);
    return { label, value: it.moyenne };
  });
}

export function OverviewPage({ data, heures, onNavigate }) {
  const kpi = data.kpi;
  const airSeries = toChartPoints(data.airSeries?.items);
  const pollution = data.pollution || [];
  const citizens = (data.citoyens || []).slice(0, 5);

  const totalActif = Number(kpi?.total_parc_actif ?? 0);
  const dispoPct = Number(kpi?.taux_disponibilite_pct ?? 0);

  return (
    <>
      <SectionHeader
        title="Vue d'ensemble — Neo-Sousse 2030"
        description="Indicateurs urbains en temps réel directement calculés depuis PostgreSQL."
      />

      <div className="metrics-grid">
        <MetricCard
          icon="⌖"
          title="Disponibilité capteurs"
          value={kpi ? `${fmtNum(dispoPct, 1)} %` : "—"}
          change={
            kpi
              ? `${kpi.capteurs_operationnels}/${totalActif} capteurs actifs (${kpi.nb_zones} zones)`
              : "En attente API"
          }
          positive={dispoPct >= 75}
          subtitle="Parc actif"
        />
        <MetricCard
          icon="☘"
          title="Qualité de l'air (PM2.5)"
          value={kpi?.pm25_moyen != null ? `${fmtNum(kpi.pm25_moyen, 1)} µg/m³` : "—"}
          change={kpi?.pm25_pic != null ? `Pic ${heures}h : ${fmtNum(kpi.pm25_pic, 1)} µg/m³` : "Aucune mesure récente"}
          positive={Number(kpi?.pm25_moyen ?? 0) <= 25}
          subtitle={`Moy. ${heures}h`}
        />
        <MetricCard
          icon="⚒"
          title="Prédictives ce mois"
          value={kpi ? String(kpi.nb_predictives_mois ?? 0) : "—"}
          change={kpi ? `${fmtNum(kpi.co2_evite_predictives, 2)} kg CO₂ évités` : "En attente API"}
          positive
          subtitle="Maintenance IA"
        />
        <MetricCard
          icon="⇄"
          title="CO₂ évité (autonomes)"
          value={kpi ? `${fmtNum(kpi.co2_evite_trajets, 1)} kg` : "—"}
          change={kpi ? `${kpi.nb_vehicules_autonomes} véhicules autonomes` : "En attente API"}
          positive
          subtitle="Flotte municipale"
        />
      </div>

      <div className="content-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Évolution de la qualité de l'air (PM2.5)</h3>
              <p>Moyenne horaire agrégée sur les dernières {heures} heures</p>
            </div>
            <span className="period-label">
              {SENSOR_TYPE_LABELS.qualite_air} · {data.airSeries?.unite || "µg/m3"}
            </span>
          </div>
          <TimeSeriesChart points={airSeries} unite={data.airSeries?.unite || "µg/m3"} color="#12aeca" />
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>État du parc de capteurs</h3>
              <p>Répartition hors capteurs retirés</p>
            </div>
          </div>
          <div className="status-item">
            <span className="status-dot green" />
            <span>Opérationnels (≤ 24h)</span>
            <strong>{kpi?.capteurs_operationnels ?? "—"}</strong>
          </div>
          <div className="status-item">
            <span className="status-dot yellow" />
            <span>En maintenance</span>
            <strong>{kpi?.capteurs_maintenance ?? "—"}</strong>
          </div>
          <div className="status-item">
            <span className="status-dot red" />
            <span>Hors service</span>
            <strong>{kpi?.capteurs_hors_ligne ?? "—"}</strong>
          </div>
          <div className="status-item">
            <span className="status-dot gray" />
            <span>Retirés (exclus du taux)</span>
            <strong>{kpi?.capteurs_retires ?? "—"}</strong>
          </div>
          <div className="progress-track lg">
            <div className="progress-fill" style={{ width: `${Math.min(100, Math.max(0, dispoPct))}%` }} />
          </div>
          <p className="progress-caption">{fmtNum(dispoPct, 1)} % de disponibilité réseau</p>
          <button type="button" className="text-button" onClick={() => onNavigate("Carte & Thermique")}>
            Ouvrir la carte thermique →
          </button>
        </div>
      </div>

      <div className="content-grid equal">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Zones les plus polluées (Q1)</h3>
              <p>Classement PM2.5 sur les dernières {heures}h</p>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate("Carte & Thermique")}>
              Carte →
            </button>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Moyenne</th>
                  <th>Pic</th>
                  <th>Qualité</th>
                </tr>
              </thead>
              <tbody>
                {pollution.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="empty-cell">Aucune mesure de pollution disponible.</td>
                  </tr>
                ) : (
                  pollution.slice(0, 6).map((z) => (
                    <tr key={z.id_zone}>
                      <td className="strong-cell">{z.nom_zone}</td>
                      <td>{fmtNum(z.moyenne_pollution, 2)} {z.unite}</td>
                      <td>{fmtNum(z.pic_pollution, 2)} {z.unite}</td>
                      <td>
                        <span className={`status-pill ${pollutionBadgeClass(z.niveau_qualite)}`}>
                          {z.niveau_qualite}
                        </span>
                      </td>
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
              <h3>Top citoyens engagés (Q3)</h3>
              <p>Indice composite (éco-score, consultations, mobilité)</p>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate("Citoyens")}>
              Tout voir →
            </button>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Citoyen</th>
                  <th>Zone</th>
                  <th>Indice</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {citizens.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="empty-cell">Aucune donnée citoyenne disponible.</td>
                  </tr>
                ) : (
                  citizens.map((c) => (
                    <tr key={c.id_cit}>
                      <td className="strong-cell">{c.nom}</td>
                      <td>{c.nom_zone || "—"}</td>
                      <td className="strong-cell">{fmtNum(c.indice_engagement, 1)}</td>
                      <td>{fmtNum(c.score_ecologique, 0)} / 100</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
