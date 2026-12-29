import { useState } from "react";
import { BarChart } from "../components/BarChart.jsx";
import { MetricCard } from "../components/MetricCard.jsx";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { TimeSeriesChart } from "../components/TimeSeriesChart.jsx";
import {
  availabilityColor,
  fmtNum,
  niveauQualite,
  pollutionBadgeClass,
  pollutionColor,
} from "../utils/format.js";

function toChartPoints(items) {
  return (Array.isArray(items) ? items : []).map((it) => {
    const dt = it?.horodatage ? new Date(it.horodatage) : null;
    const label =
      dt && !Number.isNaN(dt.getTime())
        ? `${String(dt.getHours()).padStart(2, "0")}:00`
        : String(it?.horodatage || "").slice(11, 16);
    return { label, value: it?.moyenne };
  });
}

export function OverviewPage({
  kpi,
  energieResume = null,
  airSeries = { items: [], unite: "µg/m3" },
  disponibilite = [],
  pollution = [],
  citoyens = [],
  heures = 24,
  onNavigate,
}) {
  const [chartMode, setChartMode] = useState("serie");
  const topCitizens = citoyens.slice(0, 5);
  const dispoPct = Number(kpi?.taux_hors_retires_pct ?? 0);
  const pm25Moyen = kpi?.pm25_moyen != null ? Number(kpi.pm25_moyen) : null;
  const pm25Pic = kpi?.pm25_pic != null ? Number(kpi.pm25_pic) : null;
  const airUnit = airSeries?.unite || kpi?.air_unite || "µg/m3";
  const seriesPoints = toChartPoints(airSeries?.items);

  const barItems =
    chartMode === "pollution"
      ? pollution.map((z) => ({
          label: z.nom_zone,
          value: z.moyenne_pollution,
          color: pollutionColor(z.moyenne_pollution),
          sublabel: `pic ${fmtNum(z.pic_pollution, 1)}`,
          badge: z.alerte_qualite_donnee ? "Alerte donnée" : "",
        }))
      : [...disponibilite]
          .sort((a, b) => Number(b.taux_disponibilite_pct || 0) - Number(a.taux_disponibilite_pct || 0))
          .map((z) => ({
            label: z.nom_zone,
            value: z.taux_disponibilite_pct,
            color: availabilityColor(z.taux_disponibilite_pct),
            sublabel: `${z.capteurs_actifs}/${z.total_parc_actif ?? z.total_capteurs} actifs`,
          }));

  return (
    <>
      <SectionHeader
        title="Vue d'ensemble — Neo-Sousse 2030"
        description="Indicateurs urbains en temps réel directement calculés depuis votre base PostgreSQL."
      />

      <div className="metrics-grid">
        <MetricCard
          icon="⌖"
          title="Disponibilité capteurs (Q2)"
          value={kpi?.total_hors_retires > 0 ? `${fmtNum(dispoPct, 1)} %` : "—"}
          change={
            kpi?.total_hors_retires > 0
              ? `${kpi.capteurs_operationnels}/${kpi.total_hors_retires} actifs (${kpi.nb_zones} zones)`
              : "En attente API"
          }
          positive={dispoPct >= 75}
          subtitle="Hors retirés"
        />
        <MetricCard
          icon="☘"
          title="Qualité de l'air (Q1)"
          value={pm25Moyen != null && Number.isFinite(pm25Moyen) ? `${fmtNum(pm25Moyen, 1)} ${airUnit}` : "—"}
          change={
            pm25Pic != null && Number.isFinite(pm25Pic)
              ? `Pic ${heures}h : ${fmtNum(pm25Pic, 1)} ${airUnit}`
              : "Aucune mesure récente"
          }
          positive={(pm25Moyen ?? 0) <= 25}
          subtitle={`Moy. ${heures}h`}
        />
        <MetricCard
          icon="ϟ"
          title="Énergie consommée"
          value={energieResume ? `${fmtNum(energieResume.total_kwh, 1)} ${energieResume.unite || "kWh"}` : "—"}
          change={
            energieResume
              ? `${energieResume.smart_meters_count} compteur(s) · pic ${fmtNum(energieResume.peak_kw, 1)}`
              : "En attente API"
          }
          subtitle={`Dernières ${heures}h`}
        />
        <MetricCard
          icon="⇄"
          title="CO₂ évité (Q5 + Q4)"
          value={kpi ? `${fmtNum((kpi.co2_evite_trajets || 0) + (kpi.co2_evite_predictives || 0), 1)} kg` : "—"}
          change={
            kpi
              ? `${kpi.nb_vehicules_autonomes} autonome(s) · ${kpi.nb_predictives_mois ?? 0} prédictive(s)`
              : "En attente API"
          }
          positive
          subtitle="Impact global"
        />
      </div>

      <div className="content-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>
                {chartMode === "serie"
                  ? `Évolution horaire qualité de l'air (${heures}h)`
                  : chartMode === "pollution"
                    ? `Pollution moyenne par zone (Q1 — ${heures}h)`
                    : `Disponibilité par arrondissement (Q2 — ${heures}h)`}
              </h3>
              <p>
                {chartMode === "serie"
                  ? "Source : GET /capteurs/mesures?type_cap=qualite_air"
                  : chartMode === "pollution"
                    ? "Source : GET /zones/pollution"
                    : "Source : GET /zones/disponibilite"}
              </p>
            </div>
            <div className="toolbar">
              <button
                type="button"
                className={chartMode === "serie" ? "chip active" : "chip"}
                onClick={() => setChartMode("serie")}
              >
                Courbe 24h
              </button>
              <button
                type="button"
                className={chartMode === "pollution" ? "chip active" : "chip"}
                onClick={() => setChartMode("pollution")}
              >
                Pollution (Q1)
              </button>
              <button
                type="button"
                className={chartMode === "dispo" ? "chip active" : "chip"}
                onClick={() => setChartMode("dispo")}
              >
                Dispo (Q2)
              </button>
            </div>
          </div>
          {chartMode === "serie" ? (
            <TimeSeriesChart points={seriesPoints} unite={airUnit} color="#12aeca" />
          ) : (
            <BarChart
              items={barItems}
              unit={chartMode === "pollution" ? airUnit : "%"}
              maxValue={chartMode === "dispo" ? 100 : null}
            />
          )}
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
            <span>Actifs &amp; frais (≤ {heures}h)</span>
            <strong>{kpi?.capteurs_operationnels ?? "—"}</strong>
          </div>
          <div className="status-item">
            <span className="status-dot yellow" />
            <span>En maintenance</span>
            <strong>{kpi?.capteurs_maintenance ?? "—"}</strong>
          </div>
          <div className="status-item">
            <span className="status-dot red" />
            <span>Hors ligne</span>
            <strong>{kpi?.capteurs_hors_ligne ?? "—"}</strong>
          </div>
          <div className="status-item">
            <span className="status-dot gray" />
            <span>Retirés (exclus du taux)</span>
            <strong>{kpi?.capteurs_retires ?? "—"}</strong>
          </div>
          <div className="progress-track lg">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, dispoPct))}%` }}
            />
          </div>
          <p className="progress-caption">{fmtNum(dispoPct, 1)} % de disponibilité réseau</p>
          <button
            type="button"
            className="text-button"
            onClick={() => onNavigate?.("Carte & Thermique")}
          >
            Ouvrir la carte thermique →
          </button>
        </div>
      </div>

      <div className="content-grid equal">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Zones les plus polluées (Q1)</h3>
              <p>Classement qualité de l'air sur les dernières {heures}h</p>
            </div>
            <button
              type="button"
              className="text-button"
              onClick={() => onNavigate?.("Carte & Thermique")}
            >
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
                    <td colSpan="4" className="empty-cell">
                      Aucune mesure de pollution disponible.
                    </td>
                  </tr>
                ) : (
                  pollution.slice(0, 6).map((z) => {
                    const niveau = z.niveau_qualite || niveauQualite(z.moyenne_pollution);
                    return (
                      <tr key={z.id_zone}>
                        <td className="strong-cell">
                          {z.nom_zone}
                          {z.alerte_qualite_donnee && (
                            <div className="sub-meta">⚠ Capteur/intervention à vérifier</div>
                          )}
                        </td>
                        <td>
                          {fmtNum(z.moyenne_pollution, 2)} {z.unite || airUnit}
                        </td>
                        <td>
                          {fmtNum(z.pic_pollution, 2)} {z.unite || airUnit}
                        </td>
                        <td>
                          <span className={`status-pill ${pollutionBadgeClass(niveau)}`}>
                            {niveau}
                          </span>
                        </td>
                      </tr>
                    );
                  })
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
            <button
              type="button"
              className="text-button"
              onClick={() => onNavigate?.("Citoyens")}
            >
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
                {topCitizens.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="empty-cell">
                      Aucune donnée citoyenne disponible.
                    </td>
                  </tr>
                ) : (
                  topCitizens.map((c) => (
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
