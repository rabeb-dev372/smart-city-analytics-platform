import { useCallback, useEffect, useState } from "react";
import * as api from "./services/api.js";
import { OverviewPage } from "./pages/OverviewPage.jsx";
import { CityMapPage } from "./pages/CityMapPage.jsx";
import { SensorsPage } from "./pages/SensorsPage.jsx";
import { MaintenancePage } from "./pages/MaintenancePage.jsx";
import { CitizensPage } from "./pages/CitizensPage.jsx";
import { MobilityPage } from "./pages/MobilityPage.jsx";
import { ReportsPage } from "./pages/ReportsPage.jsx";
import { SettingsPage } from "./pages/SettingsPage.jsx";

const NAV_GROUPS = [
  {
    label: "PILOTAGE",
    items: [
      ["Vue d'ensemble", "▦"],
      ["Carte & Thermique", "⌖"],
      ["Capteurs & Mesures", "⌁"],
    ],
  },
  {
    label: "MÉTIERS",
    items: [
      ["Maintenance IA", "⚒"],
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
  kpi: null,
  capteurs: [],
  disponibilite: [],
  pollution: [],
  airSeries: { items: [], unite: "µg/m3" },
  citoyens: [],
  citoyensMethode: "",
  interventions: [],
  predictives: null,
  trajets: [],
  vehicules: [],
};

function toArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

async function safeCall(fn, args = [], fallback = null) {
  if (typeof fn !== "function") return fallback;
  return fn(...args);
}

export default function App() {
  const [activePage, setActivePage] = useState("Vue d'ensemble");
  const [heures, setHeures] = useState(24);
  const [reloadTick, setReloadTick] = useState(0);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [data, setData] = useState(INITIAL_DATA);

  const reload = useCallback(() => setReloadTick((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      setStatus("loading");
      setError(null);

      const calls = [
        () => safeCall(api.fetchHealth, [], { ok: true }),
        () => safeCall(api.fetchOverviewKpis, [], null),
        () => safeCall(api.fetchCapteurs, [200], { items: [] }),
        () => safeCall(api.fetchZonesDisponibilite, [heures], { items: [] }),
        () => safeCall(api.fetchZonesPollution, [heures, 20], { items: [] }),
        () => safeCall(api.fetchMesuresSeries, ["qualite_air", heures], { items: [], unite: "µg/m3" }),
        () => safeCall(api.fetchEngagementCarbone, [20], { items: [], methode: "" }),
        () => safeCall(api.fetchInterventions, [{ limite: 50 }], { items: [] }),
        () => safeCall(api.fetchInterventionsPredictivesMois, [false], { summary: null }),
        () => safeCall(api.fetchTopTrajetsCo2, [15, true], { items: [] }),
        () => safeCall(api.fetchVehicules, [false], { items: [] }),
      ];

      const results = await Promise.allSettled(calls.map((fn) => fn()));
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

      const citoyensPayload = valueOf(6, {});
      const predictivesPayload = valueOf(8, {});
      const airPayload = valueOf(5, {});

      setData({
        kpi: valueOf(1, null),
        capteurs: toArray(valueOf(2, [])),
        disponibilite: toArray(valueOf(3, [])),
        pollution: toArray(valueOf(4, [])),
        airSeries: {
          items: toArray(airPayload),
          unite: airPayload?.unite || "µg/m3",
        },
        citoyens: toArray(citoyensPayload),
        citoyensMethode: citoyensPayload?.methode || "",
        interventions: toArray(valueOf(7, [])),
        predictives: predictivesPayload?.summary ?? predictivesPayload ?? null,
        trajets: toArray(valueOf(9, [])),
        vehicules: toArray(valueOf(10, [])),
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

  const pageContent = (() => {
    switch (activePage) {
      case "Vue d'ensemble":
        return <OverviewPage data={data} heures={heures} onNavigate={setActivePage} />;
      case "Carte & Thermique":
        return (
          <CityMapPage
            capteurs={data.capteurs}
            pollution={data.pollution}
            vehicules={data.vehicules}
          />
        );
      case "Capteurs & Mesures":
        return (
          <SensorsPage
            capteurs={data.capteurs}
            disponibilite={data.disponibilite}
            heures={heures}
          />
        );
      case "Maintenance IA":
        return (
          <MaintenancePage
            initialPredictives={data.predictives}
            initialList={data.interventions}
          />
        );
      case "Citoyens":
        return (
          <CitizensPage
            citoyens={data.citoyens}
            methode={data.citoyensMethode}
          />
        );
      case "Mobilité autonome":
        return (
          <MobilityPage
            initialTrajets={data.trajets}
            vehicules={data.vehicules}
          />
        );
      case "Rapports":
        return <ReportsPage data={data} heures={heures} />;
      case "Paramètres":
        return (
          <SettingsPage
            heures={heures}
            onChangeHeures={setHeures}
            onReload={reload}
          />
        );
      default:
        return <OverviewPage data={data} heures={heures} onNavigate={setActivePage} />;
    }
  })();

  const pillLabel =
    status === "ok"
      ? "● API connectée"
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
