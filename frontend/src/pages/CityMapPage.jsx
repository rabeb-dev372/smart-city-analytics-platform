import { useState } from "react";
import {
  Circle,
  CircleMarker,
  LayerGroup,
  MapContainer,
  Popup,
  TileLayer,
} from "react-leaflet";
import { SectionHeader } from "../components/SectionHeader.jsx";
import {
  fmtNum,
  fmtShortId,
  getZoneCoords,
  niveauQualite,
  pollutionColor,
  SENSOR_TYPE_LABELS,
  STATUS_LABELS,
  statusColor,
} from "../utils/format.js";

export function CityMapPage({
  capteurs = [],
  pollution = [],
  vehicules = [],
  heures = 48,
}) {
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statutFilter, setStatutFilter] = useState("ALL");
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showVehicles, setShowVehicles] = useState(true);

  const types = Array.from(new Set(capteurs.map((c) => c.type_cap))).sort();

  const filteredCapteurs = capteurs.filter((c) => {
    const okType = typeFilter === "ALL" || c.type_cap === typeFilter;
    const okStatut = statutFilter === "ALL" || c.statut === statutFilter;
    return (
      okType &&
      okStatut &&
      Number.isFinite(Number(c.lat)) &&
      Number.isFinite(Number(c.lng))
    );
  });

  const heatPoints = pollution
    .map((z) => {
      const lat = Number(z.lat);
      const lng = Number(z.lng);
      const coords =
        Number.isFinite(lat) && Number.isFinite(lng)
          ? [lat, lng]
          : getZoneCoords(z.nom_zone);
      return {
        ...z,
        coords,
        niveau_qualite:
          z.niveau_qualite || niveauQualite(z.moyenne_pollution),
      };
    })
    .filter((z) => Array.isArray(z.coords));

  const activeVehicles = vehicules.filter(
    (v) =>
      v.lat != null &&
      v.lng != null &&
      Number.isFinite(Number(v.lat)) &&
      Number.isFinite(Number(v.lng))
  );

  return (
    <>
      <SectionHeader
        title="Carte interactive & Carte thermique de pollution"
        description={`Localisation réelle des capteurs (lat/lng PostgreSQL), couche thermique PM2.5 (${heures}h) et dernières positions GPS de la flotte.`}
      />

      <div className="panel">
        <div className="panel-heading">
          <div className="toolbar">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">Tous les types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {SENSOR_TYPE_LABELS[t] || t}
                </option>
              ))}
            </select>

            <select
              value={statutFilter}
              onChange={(e) => setStatutFilter(e.target.value)}
            >
              <option value="ALL">Tous les statuts</option>
              <option value="actif">Actif</option>
              <option value="maintenance">Maintenance</option>
              <option value="hors_ligne">Hors service</option>
            </select>

            <label className="toggle-inline">
              <input
                type="checkbox"
                checked={showHeatmap}
                onChange={(e) => setShowHeatmap(e.target.checked)}
              />
              Carte thermique PM2.5
            </label>

            <label className="toggle-inline">
              <input
                type="checkbox"
                checked={showVehicles}
                onChange={(e) => setShowVehicles(e.target.checked)}
              />
              Véhicules autonomes
            </label>
          </div>
          <span className="period-label">
            {filteredCapteurs.length} capteur(s) · {activeVehicles.length}{" "}
            véhicule(s)
          </span>
        </div>

        <MapContainer
          center={[35.825, 10.595]}
          zoom={11}
          minZoom={10}
          maxZoom={18}
          scrollWheelZoom
          style={{
            height: "520px",
            width: "100%",
            borderRadius: "10px",
            zIndex: 1,
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Couche thermique PM2.5 */}
          {showHeatmap &&
            heatPoints.map((z) => {
              const color = pollutionColor(z.moyenne_pollution);
              const val = Number(z.moyenne_pollution) || 0;
              const outerRadius = (700 + Math.min(val, 60) * 32) * 1.45;
              const innerRadius = 420 + Math.min(val, 60) * 18;
              const popupContent = (
                <Popup>
                  <strong>Zone thermique : {z.nom_zone}</strong>
                  <br />
                  PM2.5 moyen ({heures}h) : {fmtNum(z.moyenne_pollution, 2)}{" "}
                  {z.unite || ""}
                  <br />
                  Pic : {fmtNum(z.pic_pollution, 2)} {z.unite || ""}
                  <br />
                  Niveau : {z.niveau_qualite} ({z.nb_mesures} mesures)
                </Popup>
              );

              return (
                <LayerGroup key={`heat-${z.id_zone}`}>
                  <Circle
                    center={z.coords}
                    radius={outerRadius}
                    pathOptions={{
                      color: "transparent",
                      fillColor: color,
                      fillOpacity: 0.14,
                    }}
                  >
                    {popupContent}
                  </Circle>
                  <Circle
                    center={z.coords}
                    radius={innerRadius}
                    pathOptions={{
                      color,
                      weight: 1,
                      fillColor: color,
                      fillOpacity: 0.34,
                    }}
                  >
                    {popupContent}
                  </Circle>
                </LayerGroup>
              );
            })}

          {/* Capteurs réels (public.capteur) */}
          {filteredCapteurs.map((c) => {
            const color = statusColor(c.statut);
            return (
              <CircleMarker
                key={c.uuid_capteur || c.id}
                center={[Number(c.lat), Number(c.lng)]}
                radius={7}
                pathOptions={{
                  color: "#fff",
                  weight: 1.5,
                  fillColor: color,
                  fillOpacity: 0.95,
                }}
              >
                <Popup>
                  <strong>{SENSOR_TYPE_LABELS[c.type_cap] || c.type_cap}</strong>
                  <br />
                  Zone : {c.nom_zone}
                  <br />
                  UUID :{" "}
                  <span className="mono">
                    {fmtShortId(c.uuid_capteur || c.id)}
                  </span>
                  <br />
                  Statut : {STATUS_LABELS[c.statut] || c.statut}
                  <br />
                  Dernière mesure :{" "}
                  {c.derniere_valeur != null
                    ? `${fmtNum(c.derniere_valeur, 2)} ${c.unite || ""}`
                    : "Aucune"}
                  <br />
                  Propriétaire : {c.proprietaire_nom || "—"}
                </Popup>
              </CircleMarker>
            );
          })}

          {/* Véhicules municipaux (public.vehicule + public.position) */}
          {showVehicles &&
            activeVehicles.map((v) => (
              <CircleMarker
                key={`veh-${v.imm}`}
                center={[Number(v.lat), Number(v.lng)]}
                radius={8}
                pathOptions={{
                  color: "#10243e",
                  weight: 2,
                  fillColor: v.est_autonome ? "#2563eb" : "#64748b",
                  fillOpacity: 0.95,
                }}
              >
                <Popup>
                  <strong>{v.imm}</strong> ({v.type_v})
                  <br />
                  Énergie : {v.energie}
                  <br />
                  Vitesse : {fmtNum(v.vitesse, 1)} km/h
                  <br />
                  CO₂ évité : {fmtNum(v.economie_co2_totale, 2)} kg
                </Popup>
              </CircleMarker>
            ))}
        </MapContainer>

        <div className="map-legend">
          <div className="legend-group">
            <span className="legend-item">
              <span className="swatch" style={{ background: "#16a085" }} />{" "}
              Capteur actif
            </span>
            <span className="legend-item">
              <span className="swatch" style={{ background: "#e5a63a" }} />{" "}
              Maintenance
            </span>
            <span className="legend-item">
              <span className="swatch" style={{ background: "#d45c61" }} />{" "}
              Hors service
            </span>
            <span className="legend-item">
              <span className="swatch" style={{ background: "#2563eb" }} />{" "}
              Véhicule autonome
            </span>
          </div>
          <div className="legend-group">
            <span className="legend-item">
              <span className="swatch" style={{ background: "#16a34a" }} /> ≤15
            </span>
            <span className="legend-item">
              <span className="swatch" style={{ background: "#eab308" }} />{" "}
              15–25
            </span>
            <span className="legend-item">
              <span className="swatch" style={{ background: "#f97316" }} />{" "}
              25–35
            </span>
            <span className="legend-item">
              <span className="swatch" style={{ background: "#dc2626" }} />{" "}
              &gt;35 µg/m³
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
