import { useEffect, useMemo, useRef, useState } from "react";
import { MetricCard } from "../components/MetricCard.jsx";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { TimeSeriesChart } from "../components/TimeSeriesChart.jsx";
import {
  fetchCapteurs,
  fetchMesuresSeries,
  getWsBase,
  postMesure,
} from "../services/api.js";
import { fmtNum, fmtShortId, SENSOR_TYPE_LABELS } from "../utils/format.js";

const CHART_COLORS = {
  qualite_air: "#12aeca",
  trafic: "#2563eb",
  energie: "#d97706",
  dechets: "#16a34a",
  eclairage: "#7c3aed",
  temperature: "#ef4444",
  bruit: "#475569",
};

const DEFAULT_UNITS = {
  qualite_air: "µg/m3",
  trafic: "veh/h",
  energie: "kWh",
  dechets: "%",
  eclairage: "lux",
  temperature: "°C",
  bruit: "dB",
};

const SENSOR_TYPES = Object.keys(CHART_COLORS);

function hourBucketKey(isoString) {
  if (!isoString) return "";
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return String(isoString).slice(0, 13);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  const h = String(dt.getHours()).padStart(2, "0");
  return `${y}-${m}-${d}T${h}:00`;
}

function formatHourLabel(isoString) {
  if (!isoString) return "—";
  const dt = new Date(isoString);
  if (!Number.isNaN(dt.getTime())) {
    return `${String(dt.getHours()).padStart(2, "0")}:00`;
  }
  return String(isoString).slice(11, 16) || "—";
}

function formatTimestamp(isoString) {
  if (!isoString) return "—";
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return String(isoString);
  return dt.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function MeasuresPage({ heures = 24, onChangeHeures }) {
  const [selectedType, setSelectedType] = useState("qualite_air");
  const selectedTypeRef = useRef(selectedType);
  useEffect(() => {
    selectedTypeRef.current = selectedType;
  }, [selectedType]);

  const [capteurs, setCapteurs] = useState([]);
  const [series, setSeries] = useState({ items: [], unite: "" });
  const [loadedKey, setLoadedKey] = useState("");
  const [loadingCapteurs, setLoadingCapteurs] = useState(true);

  const seriesKey = `${selectedType}:${heures}`;
  const loadingSeries = loadedKey !== seriesKey;

  const [wsConnected, setWsConnected] = useState(false);
  const [liveMeasures, setLiveMeasures] = useState([]);

  // Formulaire d'injection
  const [formUuid, setFormUuid] = useState("");
  const [formValeur, setFormValeur] = useState("28.5");
  const [formUnite, setFormUnite] = useState("µg/m3");
  const [submitting, setSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState(null);

  // Chargement initial des capteurs via GET /capteurs
  useEffect(() => {
    let cancelled = false;

    fetchCapteurs({ limite: 200 })
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        setCapteurs(items);
        if (items.length > 0) {
          const preferred =
            items.find((c) => (c.type_cap || "").toLowerCase() === selectedTypeRef.current) ||
            items[0];
          setFormUuid((prev) => prev || preferred.uuid_capteur);
          setFormUnite(
            preferred.unite ||
              DEFAULT_UNITS[(preferred.type_cap || "").toLowerCase()] ||
              "µg/m3"
          );
        }
      })
      .catch(() => {
        if (!cancelled) setCapteurs([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCapteurs(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Chargement de l'historique initial via GET /capteurs/mesures
  useEffect(() => {
    let cancelled = false;

    fetchMesuresSeries(selectedType, Math.min(heures, 720))
      .then((res) => {
        if (cancelled) return;
        setSeries({
          items: Array.isArray(res?.items) ? res.items : [],
          unite: res?.unite || DEFAULT_UNITS[selectedType] || "",
        });
      })
      .catch(() => {
        if (!cancelled) setSeries({ items: [], unite: "" });
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(seriesKey);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedType, heures, seriesKey]);

  // Connexion WebSocket /ws/mesures avec reconnexion automatique simple
  useEffect(() => {
    let ws = null;
    let reconnectTimer = null;
    let isUnmounted = false;

    const connect = () => {
      if (isUnmounted) return;
      const wsUrl = `${getWsBase()}/ws/mesures`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        if (!isUnmounted) setWsConnected(true);
      };

      ws.onmessage = (event) => {
        if (isUnmounted) return;
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (!msg || typeof msg !== "object") return;

        // 1. Ajouter au flux temps réel (tableau)
        setLiveMeasures((prev) => [msg, ...prev].slice(0, 50));

        // 2. Mettre à jour la dernière valeur du capteur correspondant
        if (msg.uuid_capteur) {
          setCapteurs((prev) =>
            prev.map((c) =>
              c.uuid_capteur === msg.uuid_capteur
                ? {
                    ...c,
                    derniere_valeur: msg.valeur,
                    unite: msg.unite || c.unite,
                    derniere_mesure_at: msg.horodatage_tz || msg.horodatage,
                  }
                : c
            )
          );
        }

        // 3. Mettre à jour la courbe immédiatement si le type correspond
        const msgType = String(msg.type_cap || "").toLowerCase();
        if (msgType === selectedTypeRef.current.toLowerCase()) {
          const val = Number(msg.valeur);
          if (Number.isFinite(val)) {
            const stamp = msg.horodatage || msg.horodatage_tz || new Date().toISOString();
            const bucket = hourBucketKey(stamp);

            setSeries((prev) => {
              const items = [...prev.items];
              const idx = items.findIndex(
                (it) => hourBucketKey(it.horodatage) === bucket
              );

              if (idx >= 0) {
                const current = items[idx];
                const oldCount = Number(current.nb_mesures || 0);
                const oldAvg = Number(current.moyenne || 0);
                const oldMin = Number(current.minimum ?? oldAvg);
                const oldMax = Number(current.maximum ?? oldAvg);
                const nextCount = oldCount + 1;
                const nextAvg = (oldAvg * oldCount + val) / nextCount;

                items[idx] = {
                  ...current,
                  moyenne: Number(nextAvg.toFixed(2)),
                  minimum: Number(Math.min(oldMin, val).toFixed(2)),
                  maximum: Number(Math.max(oldMax, val).toFixed(2)),
                  nb_mesures: nextCount,
                  unite: msg.unite || current.unite,
                };
              } else {
                items.push({
                  horodatage: stamp,
                  unite: msg.unite || prev.unite,
                  moyenne: Number(val.toFixed(2)),
                  minimum: Number(val.toFixed(2)),
                  maximum: Number(val.toFixed(2)),
                  nb_mesures: 1,
                });
              }

              return {
                items,
                unite: prev.unite || msg.unite || "",
              };
            });
          }
        }
      };

      ws.onerror = () => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      };

      ws.onclose = () => {
        if (!isUnmounted) {
          setWsConnected(false);
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      isUnmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) {
        ws.onclose = null;
        ws.close();
      }
    };
  }, []);

  const handleSelectSensor = (uuid) => {
    setFormUuid(uuid);
    const sensor = capteurs.find((c) => c.uuid_capteur === uuid);
    if (sensor) {
      const nextUnit =
        sensor.unite || DEFAULT_UNITS[(sensor.type_cap || "").toLowerCase()] || "";
      if (nextUnit) setFormUnite(nextUnit);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formUuid || formValeur === "" || !formUnite.trim()) return;

    setSubmitting(true);
    setFormFeedback(null);
    try {
      await postMesure({
        uuid_capteur: formUuid,
        valeur: Number(formValeur),
        unite: formUnite.trim(),
      });
      setFormFeedback({
        ok: true,
        text: "Mesure envoyée et diffusée en temps réel.",
      });
    } catch (err) {
      setFormFeedback({
        ok: false,
        text: err?.message || "Erreur lors de l'envoi de la mesure.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const points = useMemo(
    () =>
      series.items.map((it) => ({
        label: formatHourLabel(it?.horodatage),
        value: it?.moyenne,
      })),
    [series.items]
  );

  const kpis = useMemo(() => {
    const items = series.items;
    const totalMesures = items.reduce((sum, it) => sum + Number(it.nb_mesures || 0), 0);
    const avgVal =
      totalMesures > 0
        ? items.reduce(
            (sum, it) => sum + Number(it.moyenne || 0) * Number(it.nb_mesures || 0),
            0
          ) / totalMesures
        : null;
    const peakVal =
      items.length > 0
        ? Math.max(...items.map((it) => Number(it.maximum ?? it.moyenne ?? 0)))
        : null;
    const latestLive = liveMeasures[0] || null;
    return {
      totalMesures,
      avgVal,
      peakVal,
      latestLive,
    };
  }, [series.items, liveMeasures]);

  return (
    <>
      <SectionHeader
        title="Mesures en temps réel (WebSocket)"
        description="Flux live des capteurs via WebSocket (/ws/mesures) avec historique initial (GET /capteurs/mesures) et injection directe."
        right={
          <div className="toolbar">
            <span className={wsConnected ? "status-pill online" : "status-pill offline"}>
              {wsConnected ? "● Connecté" : "○ Déconnecté"}
            </span>
            {[12, 24, 48, 168].map((h) => (
              <button
                key={h}
                type="button"
                className={heures === h ? "chip active" : "chip"}
                onClick={() => onChangeHeures?.(h)}
              >
                {h === 168 ? "7 jours" : `${h}h`}
              </button>
            ))}
          </div>
        }
      />

      <div className="metrics-grid">
        <MetricCard
          icon="◉"
          title="Dernière mesure live"
          value={
            kpis.latestLive
              ? `${fmtNum(kpis.latestLive.valeur, 2)} ${kpis.latestLive.unite}`
              : "En attente…"
          }
          subtitle={
            kpis.latestLive
              ? `${kpis.latestLive.nom_zone || ""} · ${SENSOR_TYPE_LABELS[kpis.latestLive.type_cap] || kpis.latestLive.type_cap}`
              : `${liveMeasures.length} reçue(s)`
          }
        />
        <MetricCard
          icon="≈"
          title={`Moyenne (${SENSOR_TYPE_LABELS[selectedType] || selectedType})`}
          value={
            kpis.avgVal !== null
              ? `${fmtNum(kpis.avgVal, 2)} ${series.unite}`
              : "—"
          }
          subtitle={`Fenêtre ${heures}h`}
        />
        <MetricCard
          icon="▲"
          title="Pic observé"
          value={
            kpis.peakVal !== null
              ? `${fmtNum(kpis.peakVal, 2)} ${series.unite}`
              : "—"
          }
          subtitle={`${series.items.length} tranche(s) horaire(s)`}
        />
        <MetricCard
          icon="▤"
          title="Total mesures"
          value={String(kpis.totalMesures)}
          subtitle={`${capteurs.length} capteur(s) suivi(s)`}
        />
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-heading">
          <div>
            <h3>Injecter une mesure de test</h3>
            <p>Envoie un POST /capteurs/mesures et diffuse immédiatement via WebSocket</p>
          </div>
          {formFeedback && (
            <span className={formFeedback.ok ? "status-pill online" : "status-pill offline"}>
              {formFeedback.text}
            </span>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="toolbar"
          style={{ flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}
        >
          <label style={{ display: "flex", flexDirection: "column", gap: 4, flex: "2 1 280px" }}>
            <span className="nav-label" style={{ margin: 0, padding: 0 }}>
              Capteur (uuid_capteur)
            </span>
            <select
              value={formUuid}
              onChange={(e) => handleSelectSensor(e.target.value)}
              disabled={loadingCapteurs || capteurs.length === 0}
              required
            >
              {capteurs.length === 0 ? (
                <option value="">
                  {loadingCapteurs ? "Chargement des capteurs…" : "Aucun capteur disponible"}
                </option>
              ) : (
                capteurs.map((c) => (
                  <option key={c.uuid_capteur} value={c.uuid_capteur}>
                    {c.nom_zone} · {SENSOR_TYPE_LABELS[c.type_cap] || c.type_cap} (
                    {fmtShortId(c.uuid_capteur)})
                  </option>
                ))
              )}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, flex: "1 1 120px" }}>
            <span className="nav-label" style={{ margin: 0, padding: 0 }}>
              Valeur
            </span>
            <input
              type="number"
              step="any"
              value={formValeur}
              onChange={(e) => setFormValeur(e.target.value)}
              required
              style={{
                padding: "7px 10px",
                border: "1px solid var(--border)",
                borderRadius: 8,
                background: "#fff",
              }}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, flex: "1 1 120px" }}>
            <span className="nav-label" style={{ margin: 0, padding: 0 }}>
              Unité
            </span>
            <input
              type="text"
              value={formUnite}
              onChange={(e) => setFormUnite(e.target.value)}
              maxLength={30}
              required
            />
          </label>

          <button
            type="submit"
            className="primary-button"
            disabled={submitting || !formUuid}
          >
            {submitting ? "Envoi…" : "Envoyer"}
          </button>
        </form>
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-heading">
          <div>
            <h3>Courbe temps réel — {SENSOR_TYPE_LABELS[selectedType] || selectedType}</h3>
            <p>Historique horaire + mise à jour instantanée à chaque message WebSocket</p>
          </div>
          <div className="toolbar">
            {SENSOR_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={selectedType === type ? "chip active" : "chip"}
                onClick={() => setSelectedType(type)}
              >
                {SENSOR_TYPE_LABELS[type]}
              </button>
            ))}
          </div>
        </div>
        {loadingSeries ? (
          <div className="chart-empty">Chargement de la série temporelle…</div>
        ) : (
          <TimeSeriesChart
            points={points}
            unite={series.unite}
            color={CHART_COLORS[selectedType] || "#12aeca"}
          />
        )}
      </div>

      <div className="content-grid equal">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Flux WebSocket en direct</h3>
              <p>{liveMeasures.length} mesure(s) reçue(s) depuis l&apos;ouverture de la page</p>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Horodatage</th>
                  <th>Zone</th>
                  <th>Type</th>
                  <th>Capteur</th>
                  <th>Valeur</th>
                </tr>
              </thead>
              <tbody>
                {liveMeasures.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-cell">
                      Aucune mesure reçue en direct pour l&apos;instant. Utilisez le formulaire
                      ci-dessus ou curl pour injecter une mesure.
                    </td>
                  </tr>
                ) : (
                  liveMeasures.map((m, idx) => (
                    <tr key={`${m.id_mesure || "live"}-${idx}`}>
                      <td>{formatTimestamp(m.horodatage_tz || m.horodatage)}</td>
                      <td className="strong-cell">{m.nom_zone || "—"}</td>
                      <td>{SENSOR_TYPE_LABELS[m.type_cap] || m.type_cap}</td>
                      <td className="mono">{fmtShortId(m.uuid_capteur)}</td>
                      <td className="strong-cell">
                        {fmtNum(m.valeur, 2)} {m.unite}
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
              <h3>Dernières valeurs par capteur</h3>
              <p>Mise à jour automatique dès réception WebSocket</p>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Capteur</th>
                  <th>Zone</th>
                  <th>Type</th>
                  <th>Dernière valeur</th>
                </tr>
              </thead>
              <tbody>
                {capteurs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="empty-cell">
                      {loadingCapteurs ? "Chargement…" : "Aucun capteur trouvé."}
                    </td>
                  </tr>
                ) : (
                  capteurs.slice(0, 20).map((c) => (
                    <tr key={c.uuid_capteur}>
                      <td className="mono">{fmtShortId(c.uuid_capteur)}</td>
                      <td className="strong-cell">{c.nom_zone}</td>
                      <td>{SENSOR_TYPE_LABELS[c.type_cap] || c.type_cap}</td>
                      <td className="strong-cell">
                        {c.derniere_valeur != null
                          ? `${fmtNum(c.derniere_valeur, 2)} ${c.unite || ""}`
                          : "—"}
                      </td>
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
