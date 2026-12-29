import { useState } from "react";
import { SectionHeader } from "../components/SectionHeader.jsx";
import { getApiBase, getDefaultApiBase, setApiBase } from "../services/api.js";

export function SettingsPage({ heures, health, onChangeHeures, onReload }) {
  const [apiUrl, setApiUrl] = useState(getApiBase());
  const [windowHours, setWindowHours] = useState(String(heures));
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setApiBase(apiUrl);
    const parsed = Math.max(1, Math.min(8760, Number(windowHours) || 24));
    onChangeHeures(parsed);
    setSaved(true);
    onReload();
  };

  const handleReset = () => {
    const def = getDefaultApiBase();
    setApiUrl(def);
    setApiBase("");
    setWindowHours("24");
    onChangeHeures(24);
    setSaved(true);
    onReload();
  };

  return (
    <>
      <SectionHeader
        title="Paramètres de la plateforme"
        description="Configuration de l'URL de l'API FastAPI et de la fenêtre temporelle d'analyse (persistées dans le navigateur)."
      />
      <div className="panel settings-panel">
        <label htmlFor="api-url">URL de l'API FastAPI</label>
        <input
          id="api-url"
          type="url"
          value={apiUrl}
          onChange={(e) => {
            setApiUrl(e.target.value);
            setSaved(false);
          }}
          placeholder="http://127.0.0.1:8000"
        />

        <label htmlFor="window-hours">Fenêtre d'analyse par défaut (Q1 &amp; Q2)</label>
        <select
          id="window-hours"
          value={windowHours}
          onChange={(e) => {
            setWindowHours(e.target.value);
            setSaved(false);
          }}
        >
          <option value="12">Dernières 12 heures</option>
          <option value="24">Dernières 24 heures (par défaut)</option>
          <option value="48">Dernières 48 heures</option>
          <option value="168">Derniers 7 jours</option>
        </select>

        {health && (
          <div className="info-note" style={{ marginTop: "18px", marginBottom: 0 }}>
            <strong>Dernier contrôle /health :</strong> base <code>{health.database || "—"}</code> ·
            fuseau <code>{health.timezone || "—"}</code>
          </div>
        )}

        <div className="report-actions" style={{ marginTop: "20px" }}>
          <button type="button" className="primary-button" onClick={handleSave}>
            Enregistrer &amp; recharger
          </button>
          <button type="button" className="secondary-button" onClick={handleReset}>
            Réinitialiser
          </button>
        </div>

        {saved && (
          <p className="success-message">
            Préférences enregistrées et données rechargées depuis {getApiBase()}.
          </p>
        )}
      </div>
    </>
  );
}
