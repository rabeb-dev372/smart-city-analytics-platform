import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchCapteurs,
  fetchEnergieResume,
  fetchEngagementCarbone,
  fetchHealth,
  fetchInterventions,
  fetchInterventionsPredictivesMois,
  fetchMesuresSeries,
  fetchTopTrajetsCo2,
  fetchVehicules,
  fetchZones,
  fetchZonesDisponibilite,
  fetchZonesPollution,
} from "./services/api.js";
import { computeOverviewKpis } from "./utils/format.js";
import { OverviewPage } from "./pages/OverviewPage.jsx";
import { CityMapPage } from "./pages/CityMapPage.jsx";
import { SensorsPage } from "./pages/SensorsPage.jsx";
import { MeasuresPage } from "./pages/MeasuresPage.jsx";
import { MaintenancePage } from "./pages/MaintenancePage.jsx";
import { CitizensPage } from "./pages/CitizensPage.jsx";
import { MobilityPage } from "./pages/MobilityPage.jsx";
import { ReportsPage } from "./pages/ReportsPage.jsx";
import { SettingsPage } from "./pages/SettingsPage.jsx";

const STORAGE_KEY_HOURS = "neosousse_window_hours";

function loadInitialHours() {
  try {
    const raw = Number(localStorage.getItem(STORAGE_KEY_HOURS));
    if (Number.isFinite(raw) && raw >= 1 && raw <= 8760) return Math.round(raw);
  } catch {
    // localStorage indisponible
  }
  return 24;
}

const NAV_GROUPS = [
  {
    label: "PILOTAGE",
    items: [
      ["Vue d'ensemble", "▦"],
      ["Carte & Thermique", "⌖"],
      ["Capteurs & Mesures", "⌁"],
      ["Mesures", "◉"],
    ],
  },
  {
    label: "MÉTIERS",
    items: [
      ["Maintenance & Interventions IA", "⚒"],
      ["Citoyens", "★"],
      ["Mobilité autonome", "⇄"],
    ],
  },
  {
    label: "SYSTÈME",
    items: [
      ["Rapports", "▤"],
      ["Paramètres", "⚙"],
    ],
  },
];

const INITIAL_DATA = {
  health: null,
  zones: [],
  capteurs: [],
  energieResume: null,
  disponibilite: [],
  pollution: [],
  airSeries: { items: [], unite: "µg/m3" },
  citoyens: [],
  citoyensMethode: "",
  interventions: [],
  predictivesValidees: null,
  predictivesInclEnCours: null,
  trajetsTous: [],
  vehicules: [],
};

export default function App() {
  const [activePage, setActivePage] = useState("Vue d'ensemble");
  const [heures, setHeures] = useState(loadInitialHours);
  const [reloadTick, setReloadTick] = useState(0);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [data, setData] = useState(INITIAL_DATA);

  const reload = useCallback(() => setReloadTick((n) => n + 1), []);

  const updateHeures = useCallback((nextHours) => {
    const parsed = Math.max(1, Math.min(8760, Math.round(Number(nextHours) || 24)));
    setHeures(parsed);
    try {
      localStorage.setItem(STORAGE_KEY_HOURS, String(parsed));
    } catch {
      // ignorer
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      setStatus("loading");
      setError(null);

      const results = await Promise.allSettled([
        fetchHealth(),
        fetchZones(),
        fetchCapteurs({ limite: 200 }),
        fetchEnergieResume(heures),
        fetchZonesDisponibilite(heures),
        fetchZonesPollution(heures, 50),
        fetchMesuresSeries("qualite_air", Math.min(heures, 720)),
        fetchEngagementCarbone(20),
        fetchInterventions({ limite: 100 }),
        fetchInterventionsPredictivesMois(false),
        fetchInterventionsPredictivesMois(true),
        fetchTopTrajetsCo2(50, false),
        fetchVehicules(false),
      ]);

      if (cancelled) return;

      const valueOf = (idx, fallback) =>
        results[idx].status === "fulfilled" && results[idx].value != null
          ? results[idx].value
          : fallback;

      const okCount = results.filter((r) => r.status === "fulfilled").length;
      const failedReasons = results
        .filter((r) => r.status === "rejected")
        .map((r) => r.reason?.message)
        .filter(Boolean);

      const health = valueOf(0, null);
      const zonesPayload = valueOf(1, {});
      const capteursPayload = valueOf(2, {});
      const energiePayload = valueOf(3, null);
      const dispoPayload = valueOf(4, {});
      const pollutionPayload = valueOf(5, {});
      const airPayload = valueOf(6, {});
      const citoyensPayload = valueOf(7, {});
      const invPayload = valueOf(8, {});
      const predValPayload = valueOf(9, {});
      const predAllPayload = valueOf(10, {});
      const trajetsPayload = valueOf(11, {});
      const vehiculesPayload = valueOf(12, {});

      setData({
        health,
        zones: Array.isArray(zonesPayload?.items) ? zonesPayload.items : [],
        capteurs: Array.isArray(capteursPayload?.items) ? capteursPayload.items : [],
        energieResume: energiePayload,
        disponibilite: Array.isArray(dispoPayload?.items) ? dispoPayload.items : [],
        pollution: Array.isArray(pollutionPayload?.items) ? pollutionPayload.items : [],
        airSeries: {
          items: Array.isArray(airPayload?.items) ? airPayload.items : [],
          unite: airPayload?.unite || "µg/m3",
        },
        citoyens: Array.isArray(citoyensPayload?.items) ? citoyensPayload.items : [],
        citoyensMethode: citoyensPayload?.methode || "",
        interventions: Array.isArray(invPayload?.items) ? invPayload.items : [],
        predictivesValidees: predValPayload?.summary ?? null,
        predictivesInclEnCours: predAllPayload?.summary ?? null,
        trajetsTous: Array.isArray(trajetsPayload?.items) ? trajetsPayload.items : [],
        vehicules: Array.isArray(vehiculesPayload?.items) ? vehiculesPayload.items : [],
      });

      if (okCount === 0) {
        setStatus("error");
        setError(failedReasons[0] || "API FastAPI injoignable");
      } else {
        setStatus("ok");
        setError(
          failedReasons.length > 0
            ? `Certains endpoints ont échoué (${failedReasons.length}/${results.length}) : ${failedReasons[0]}`
            : null
        );
      }
    }

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [heures, reloadTick]);

  const kpi = useMemo(
    () =>
      computeOverviewKpis({
        zones: data.zones,
        disponibilite: data.disponibilite,
        pollution: data.pollution,
        citoyens: data.citoyens,
        predictives: data.predictivesValidees,
        trajets: data.trajetsTous,
      }),
    [data]
  );

  const pageContent = (() => {
    switch (activePage) {
      case "Vue d'ensemble":
        return (
          <OverviewPage
            kpi={kpi}
            energieResume={data.energieResume}
            airSeries={data.airSeries}
            disponibilite={data.disponibilite}
            pollution={data.pollution}
            citoyens={data.citoyens}
            heures={heures}
            onNavigate={setActivePage}
          />
        );
      case "Carte & Thermique":
        return (
          <CityMapPage
            capteurs={data.capteurs}
            pollution={data.pollution}
            vehicules={data.vehicules}
            heures={heures}
          />
        );
      case "Capteurs & Mesures":
        return (
          <SensorsPage
            capteurs={data.capteurs}
            energieResume={data.energieResume}
            disponibilite={data.disponibilite}
            pollution={data.pollution}
            heures={heures}
            onChangeHeures={updateHeures}
          />
        );
      case "Mesures":
        return (
          <MeasuresPage
            heures={heures}
            onChangeHeures={updateHeures}
          />
        );
      case "Maintenance & Interventions IA":
        return (
          <MaintenancePage
            predictivesValidees={data.predictivesValidees}
            predictivesInclEnCours={data.predictivesInclEnCours}
            initialList={data.interventions}
          />
        );

      case "Citoyens":
        return (
          <CitizensPage
            initialCitoyens={data.citoyens}
            methode={data.citoyensMethode}
          />
        );
      case "Mobilité autonome":
        return (
          <MobilityPage
            initialTrajets={data.trajetsTous}
            vehicules={data.vehicules}
          />
        );
      case "Rapports":
        return (
          <ReportsPage
            kpi={kpi}
            disponibilite={data.disponibilite}
            pollution={data.pollution}
            citoyens={data.citoyens}
            predictivesValidees={data.predictivesValidees}
            trajets={data.trajetsTous}
            heures={heures}
          />
        );
      case "Paramètres":
        return (
          <SettingsPage
            heures={heures}
            health={data.health}
            onChangeHeures={updateHeures}
            onReload={reload}
          />
        );
      default:
        return (
          <OverviewPage
            kpi={kpi}
            energieResume={data.energieResume}
            airSeries={data.airSeries}
            disponibilite={data.disponibilite}
            pollution={data.pollution}
            citoyens={data.citoyens}
            heures={heures}
            onNavigate={setActivePage}
          />
        );
    }
  })();

  const pillLabel =
    status === "ok"
      ? `● API connectée${data.health?.database ? ` · ${data.health.database}` : ""}`
      : status === "loading"
        ? "◌ Chargement…"
        : "⚠ API hors ligne";

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">N</div>
          <div>
            <div className="brand-name">
              Neo<span>Sousse</span>
            </div>
            <span className="brand-sub">Smart City Analytics 2030</span>
          </div>
        </div>

        <nav>
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="nav-label">{group.label}</p>
              {group.items.map(([label, icon]) => (
                <button
                  key={label}
                  type="button"
                  className={`nav-button ${activePage === label ? "active" : ""}`}
                  onClick={() => setActivePage(label)}
                >
                  <span className="nav-icon">{icon}</span>
                  {label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div>ENISo — Section IA2 (2026/2027)</div>
          <div className="user-profile">
            <div className="avatar">NS</div>
            <div>
              <strong>Administration</strong>
              <br />
              <span>Municipalité de Sousse</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            Neo-Sousse 2030 / <strong>{activePage}</strong>
          </div>
          <div className="top-actions">
            {data.health?.timezone && (
              <span className="period-label">{data.health.timezone}</span>
            )}
            <span className={`api-pill ${status}`}>{pillLabel}</span>
            <button type="button" className="refresh-btn" onClick={reload}>
              ↻ Rafraîchir
            </button>
          </div>
        </header>

        <div className="main-content">
          {error && (
            <div className="alert-banner">
              <strong>Information API :</strong> {error}. Vérifiez que FastAPI tourne (
              <code>uvicorn app.main:app --reload</code>) et que PostgreSQL est initialisé.
            </div>
          )}
          {pageContent}
        </div>
      </main>
    </div>
  );
}
