import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Popup, CircleMarker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  fetchEngagementCarbone,
  fetchHealth,
  fetchZones,
} from "./services/api";

const initialSensors = [
  { id: "SN-001", name: "City Center", type: "Air Quality", value: "42 AQI", status: "Online" },
  { id: "SN-002", name: "Sahloul", type: "Temperature", value: "28°C", status: "Online" },
  { id: "SN-003", name: "Corniche", type: "Traffic", value: "High", status: "Online" },
  { id: "SN-004", name: "Industrial Zone", type: "Air Quality", value: "76 AQI", status: "Warning" },
  { id: "SN-005", name: "Medina", type: "Energy", value: "320 kWh", status: "Online" },
];

const fallbackMapSensors = [
  {
    id: "SN-001",
    name: "Sousse Medina",
    type: "Air Quality",
    value: "42 AQI",
    status: "Online",
    position: [35.8256, 10.6369],
  },
  {
    id: "SN-002",
    name: "Bou Jaafar",
    type: "Temperature",
    value: "28°C",
    status: "Online",
    position: [35.8315, 10.6405],
  },
  {
    id: "SN-003",
    name: "Sahloul",
    type: "Traffic",
    value: "High",
    status: "Warning",
    position: [35.8355, 10.6100],
  },
  {
    id: "SN-004",
    name: "Khezama",
    type: "Air Quality",
    value: "76 AQI",
    status: "Warning",
    position: [35.8410, 10.6250],
  },
  {
    id: "SN-005",
    name: "Port El Kantaoui",
    type: "Energy",
    value: "320 kWh",
    status: "Online",
    position: [35.8920, 10.5980],
  },
];

const navGroups = [
  {
    label: "MAIN MENU",
    items: [
      ["Overview", "▦"],
      ["City Map", "⌖"],
      ["Traffic", "⇄"],
      ["Environment", "☘"],
      ["Energy", "ϟ"],
    ],
  },
  {
    label: "ANALYTICS",
    items: [
      ["Predictions", "⌁"],
      ["Reports", "▤"],
    ],
  },
  {
    label: "SYSTEM",
    items: [["Settings", "⚙"]],
  },
];

const trafficData = [38, 55, 45, 72, 60, 85, 68, 48, 75, 58, 90, 70];
const energyData = [42, 55, 48, 68, 60, 78, 65, 85, 72, 90, 75, 82];

const sousseZoneCoords = {
  "akouda": [35.871, 10.568],
  "hammam sousse": [35.8597, 10.6014],
  "hay riadh": [35.815, 10.618],
  "kalaa kebira": [35.8736, 10.5372],
  "khezama": [35.841, 10.625],
  "msaken": [35.729, 10.58],
  "sahloul": [35.8355, 10.61],
  "sousse medina": [35.8256, 10.6369],
  "bou jaafar": [35.8315, 10.6405],
  "port el kantaoui": [35.892, 10.598],
};

function normalizeZoneKey(label) {
  return String(label ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function normalizeZonesToMapSensors(zones) {
  if (!Array.isArray(zones) || zones.length === 0) return fallbackMapSensors;

  const fallbackTypes = ["Air Quality", "Temperature", "Traffic", "Energy"];

  const mapped = zones
    .map((zone, index) => {
      const name = zone.nom_zone ?? zone.nom ?? zone.name ?? `Zone ${index + 1}`;
      const key = normalizeZoneKey(name);
      const rawLat = Number(zone.lat ?? zone.latitude ?? zone.y);
      const rawLng = Number(zone.lng ?? zone.longitude ?? zone.x);
      const coords =
        Number.isFinite(rawLat) && Number.isFinite(rawLng)
          ? [rawLat, rawLng]
          : sousseZoneCoords[key];

      if (!coords) return null;

      return {
        id: zone.id_zone ?? zone.id ?? `ZN-${index + 1}`,
        name,
        type: zone.type_zone ?? zone.type ?? fallbackTypes[index % fallbackTypes.length],
        value: zone.valeur ?? zone.indice ?? "PostgreSQL",
        status: zone.statut ?? zone.status ?? "Online",
        position: coords,
      };
    })
    .filter(Boolean);

  return mapped.length > 0 ? mapped : fallbackMapSensors;
}

function Chart({ data, color = "#16b8d5", labels = [] }) {
  const points = data
    .map((value, index) => {
      const x = 30 + (index * 540) / (data.length - 1);
      const y = 175 - value * 1.45;
      return `${x},${y}`;
    })
    .join(" ");

  const area = `30,190 ${points} 570,190`;

  return (
    <div className="chart-wrap">
      <svg viewBox="0 0 600 210" className="chart">
        {[35, 75, 115, 155, 190].map((y) => (
          <line key={y} x1="30" y1={y} x2="570" y2={y} stroke="#edf1f5" strokeDasharray="4 5" />
        ))}
        <polygon points={area} fill={color} opacity="0.09" />
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {data.map((value, index) => (
          <circle
            key={index}
            cx={30 + (index * 540) / (data.length - 1)}
            cy={175 - value * 1.45}
            r="3.5"
            fill={color}
          />
        ))}
      </svg>
      <div className="chart-labels">
        {(labels.length ? labels : ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"]).map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}

function MetricCard({ icon, title, value, change, positive = true, subtitle }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span className="metric-icon">{icon}</span>
        <span className="metric-subtitle">{subtitle}</span>
      </div>
      <p className="metric-title">{title}</p>
      <h2>{value}</h2>
      <p className={positive ? "change positive" : "change negative"}>{change}</p>
    </div>
  );
}

function SectionHeader({ title, description, action, onActionClick }) {
  return (
    <div className="section-header">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action && (
        <button
          type="button"
          className="header-action"
          onClick={onActionClick}
          style={{ border: 0 }}
        >
          {action}
        </button>
      )}
    </div>
  );
}

function SensorTable({ sensors = initialSensors }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Sensor ID</th>
            <th>Location</th>
            <th>Type</th>
            <th>Current Value</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {sensors.map((sensor) => {
            const statusClass = String(sensor.status || "online").toLowerCase();
            return (
              <tr key={sensor.id}>
                <td className="sensor-id">{sensor.id}</td>
                <td>{sensor.name}</td>
                <td>{sensor.type}</td>
                <td>{sensor.value}</td>
                <td>
                  <span className={`status-pill ${statusClass}`}>{sensor.status}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Overview({ navigate, apiState, onRefresh }) {
  const zonesCount = apiState.zones.length;
  const engagementItems = apiState.engagementItems;

  const statusBadge =
    apiState.status === "ok"
      ? "● API connectée (127.0.0.1:8000)"
      : apiState.status === "loading"
        ? "◌ Chargement API..."
        : "⚠ API hors ligne (fallback)";

  return (
    <>
      <SectionHeader
        title="City Overview"
        description="Monitor your city's performance and infrastructure in real time."
        action={`${statusBadge} · Rafraîchir`}
        onActionClick={onRefresh}
      />

      {apiState.error && (
        <div className="panel" style={{ borderColor: "#f3c677", background: "#fffaf0" }}>
          <strong>Avertissement API :</strong> {apiState.error}
        </div>
      )}

      <div className="metrics-grid">
        <MetricCard
          icon="⌖"
          title="Zones (PostgreSQL)"
          value={zonesCount > 0 ? String(zonesCount) : "248"}
          change={zonesCount > 0 ? "Données /zones" : "↑ 12 new sensors"}
          subtitle="Network status"
        />
        <MetricCard icon="⇄" title="Traffic Flow" value="78%" change="↑ 5.2% from yesterday" subtitle="Traffic efficiency" />
        <MetricCard icon="☘" title="Air Quality Index" value="42 AQI" change="↓ 8% pollution level" subtitle="Good air quality" />
        <MetricCard icon="ϟ" title="Energy Consumption" value="1,284 kWh" change="↓ 3.4% from yesterday" subtitle="Today's usage" />
      </div>

      <div className="content-grid">
        <div className="panel large-panel">
          <div className="panel-heading">
            <div>
              <h3>City Performance</h3>
              <p>Traffic activity during the day</p>
            </div>
            <span className="period-label">Today ▾</span>
          </div>
          <Chart data={trafficData} />
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Infrastructure Status</h3>
              <p>Current system overview</p>
            </div>
          </div>
          <div className="status-item">
            <span className="status-dot green" />
            <span>Online sensors</span>
            <strong>228</strong>
          </div>
          <div className="status-item">
            <span className="status-dot yellow" />
            <span>Warning sensors</span>
            <strong>15</strong>
          </div>
          <div className="status-item">
            <span className="status-dot red" />
            <span>Offline sensors</span>
            <strong>5</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: "92%" }} />
          </div>
          <p className="progress-caption">92% network availability</p>
          <button className="text-button" onClick={() => navigate("City Map")}>
            View sensor network →
          </button>
        </div>
      </div>

      <div className="content-grid bottom-grid">
        <div className="panel large-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Sensor Activity</h3>
              <p>Latest data received from the city network</p>
            </div>
            <button className="text-button" onClick={() => navigate("City Map")}>
              View all →
            </button>
          </div>
          <SensorTable />
        </div>
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Quick Actions</h3>
              <p>Access your main tools</p>
            </div>
          </div>
          {[
            ["⌖", "Explore city map", "City Map"],
            ["⇄", "Traffic analytics", "Traffic"],
            ["▤", "Generate report", "Reports"],
          ].map(([icon, label, page]) => (
            <button className="quick-action" key={page} onClick={() => navigate(page)}>
              <span>{icon}</span>
              {label}
              <b>→</b>
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Engagement Carbone (API FastAPI)</h3>
            <p>
              {apiState.engagementMethode
                ? `Méthode : ${apiState.engagementMethode}`
                : "Source : /citoyens/engagement-carbone?limite=10"}
            </p>
          </div>
          <span className="period-label">{engagementItems.length} citoyens</span>
        </div>

        {engagementItems.length > 0 ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Citoyen</th>
                  <th>Zone</th>
                  <th>Indice Engagement</th>
                  <th>Score Écologique</th>
                  <th>Consultations</th>
                  <th>Mobilité</th>
                </tr>
              </thead>
              <tbody>
                {engagementItems.map((item, index) => {
                  const fullName =
                    item.nom ??
                    item.nom_complet ??
                    ([item.prenom, item.nom].filter(Boolean).join(" ") ||
                      `Citoyen #${index + 1}`);
                  const mobilityLabel = item.moyens_preferes
                    ? `${item.moyens_preferes} (${item.nb_moyens_mobilite ?? 0})`
                    : `${item.nb_moyens_mobilite ?? 0} moyen(s)`;

                  return (
                    <tr key={item.id_cit ?? item.id_citoyen ?? item.id ?? index}>
                      <td className="sensor-id">{fullName}</td>
                      <td>{item.nom_zone ?? "-"}</td>
                      <td>{item.indice_engagement ?? "-"}</td>
                      <td>{item.score_ecologique ?? item.score ?? "-"}</td>
                      <td>{item.nb_consultations ?? "-"}</td>
                      <td>{mobilityLabel}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="disclaimer">
            {apiState.status === "loading"
              ? "Chargement des données d'engagement carbone..."
              : "Aucune donnée reçue depuis /citoyens/engagement-carbone."}
          </p>
        )}
      </div>
    </>
  );
}

function CityMapPage({ zones = [] }) {
  const sensors = normalizeZonesToMapSensors(zones);
  const [filter, setFilter] = useState("All");

  const filteredSensors = sensors.filter((sensor) => filter === "All" || sensor.type === filter);

  return (
    <>
      <SectionHeader
        title="Sousse City Map"
        description="Explore real geographic locations and smart city zones."
      />

      <div className="panel">
        <div className="map-toolbar">
          <strong>Interactive Sensor Map</strong>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option>
            <option>Air Quality</option>
            <option>Temperature</option>
            <option>Traffic</option>
            <option>Energy</option>
          </select>
        </div>

        <MapContainer
          center={[35.80, 10.59]}
          zoom={11}
          minZoom={10}
          maxZoom={18}
          maxBounds={[
            [35.66, 10.43],
            [35.93, 10.74],
          ]}
          maxBoundsViscosity={1.0}
          scrollWheelZoom={true}
          style={{
            height: "550px",
            width: "100%",
            borderRadius: "10px",
            zIndex: 1,
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {filteredSensors.map((sensor) => (
            <CircleMarker
              key={sensor.id}
              center={sensor.position}
              radius={9}
              pathOptions={{
                color: String(sensor.status).toLowerCase() === "online" ? "#16a085" : "#e5a63a",
                fillColor: String(sensor.status).toLowerCase() === "online" ? "#16a085" : "#e5a63a",
                fillOpacity: 0.9,
              }}
            >
              <Popup>
                <strong>{sensor.name}</strong>
                <br />
                Sensor ID: {sensor.id}
                <br />
                Type: {sensor.type}
                <br />
                Value: {sensor.value}
                <br />
                Status: {sensor.status}
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>

        <div className="map-legend">
          <span>🟢 Online sensors</span>
          <span>🟡 Warning sensors</span>
          <span>{filteredSensors.length} sensors displayed</span>
        </div>
      </div>

      <div className="panel">
        <h3>Sensor Locations</h3>
        <SensorTable
          sensors={filteredSensors.map((sensor) => ({
            id: sensor.id,
            name: sensor.name,
            type: sensor.type,
            value: sensor.value,
            status: sensor.status,
          }))}
        />
      </div>
    </>
  );
}

function TrafficPage() {
  return (
    <>
      <SectionHeader title="Traffic Monitoring" description="Analyze traffic flow and congestion across monitored city zones." />
      <div className="metrics-grid">
        <MetricCard icon="⇄" title="Traffic Efficiency" value="78%" change="↑ 5.2% today" />
        <MetricCard icon="◷" title="Average Speed" value="42 km/h" change="↑ 3 km/h" />
        <MetricCard icon="⌖" title="Monitored Roads" value="36" change="4 main districts" />
        <MetricCard icon="⚠" title="Congestion Alerts" value="8" change="2 require attention" positive={false} />
      </div>
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Traffic Flow Analysis</h3>
            <p>Estimated traffic activity throughout the day</p>
          </div>
          <span className="period-label">Today</span>
        </div>
        <Chart data={trafficData} />
      </div>
      <div className="panel">
        <h3>Traffic Zones</h3>
        <SensorTable
          sensors={[
            { id: "TR-001", name: "City Center", type: "Main Road", value: "High", status: "Warning" },
            { id: "TR-002", name: "Corniche", type: "Coastal Road", value: "Moderate", status: "Online" },
            { id: "TR-003", name: "Sahloul", type: "Urban Road", value: "Normal", status: "Online" },
          ]}
        />
      </div>
    </>
  );
}

function EnvironmentPage() {
  return (
    <>
      <SectionHeader title="Environment Monitoring" description="Track environmental conditions and air quality across the city." />
      <div className="metrics-grid">
        <MetricCard icon="☘" title="Air Quality Index" value="42 AQI" change="Good air quality" />
        <MetricCard icon="°" title="Temperature" value="28°C" change="Current average" />
        <MetricCard icon="◉" title="Humidity" value="64%" change="Normal conditions" />
        <MetricCard icon="♧" title="Air Sensors" value="64" change="All monitored zones" />
      </div>
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Environmental Trends</h3>
            <p>Air quality readings over the day</p>
          </div>
          <span className="period-label">Today</span>
        </div>
        <Chart data={[65, 60, 55, 48, 52, 45, 42, 48, 40, 43, 42, 38]} color="#16b8a6" />
      </div>
      <div className="panel">
        <h3>Environmental Sensors</h3>
        <SensorTable sensors={initialSensors.filter((s) => s.type === "Air Quality" || s.type === "Temperature")} />
      </div>
    </>
  );
}

function EnergyPage() {
  return (
    <>
      <SectionHeader title="Energy Management" description="Monitor energy consumption and identify opportunities for efficiency." />
      <div className="metrics-grid">
        <MetricCard icon="ϟ" title="Total Consumption" value="1,284 kWh" change="Today's consumption" />
        <MetricCard icon="▣" title="Smart Meters" value="82" change="Connected meters" />
        <MetricCard icon="◷" title="Peak Demand" value="320 kW" change="Recorded today" />
        <MetricCard icon="↓" title="Energy Savings" value="12.5%" change="Compared to baseline" />
      </div>
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Energy Consumption</h3>
            <p>Estimated energy usage throughout the day</p>
          </div>
          <span className="period-label">Today</span>
        </div>
        <Chart data={energyData} color="#e5a63a" />
      </div>
      <div className="panel">
        <h3>Energy Monitoring Points</h3>
        <SensorTable
          sensors={[
            { id: "EN-001", name: "Medina", type: "Electricity", value: "320 kWh", status: "Online" },
            { id: "EN-002", name: "City Center", type: "Electricity", value: "285 kWh", status: "Online" },
            { id: "EN-003", name: "Sahloul", type: "Electricity", value: "410 kWh", status: "Warning" },
          ]}
        />
      </div>
    </>
  );
}

function PredictionsPage() {
  return (
    <>
      <SectionHeader title="Smart Predictions" description="Explore predictive insights to support better city planning." />
      <div className="metrics-grid">
        <MetricCard icon="⌁" title="Model Accuracy" value="94.2%" change="Evaluation estimate" />
        <MetricCard icon="⇄" title="Traffic Forecast" value="Moderate" change="Next 2 hours" />
        <MetricCard icon="☘" title="Air Quality Forecast" value="Good" change="Next 24 hours" />
        <MetricCard icon="ϟ" title="Energy Demand" value="+8.5%" change="Expected tomorrow" />
      </div>
      <div className="panel">
        <h3>Prediction Insights</h3>
        <div className="insight-card">
          <span className="insight-icon">⇄</span>
          <div>
            <strong>Traffic congestion forecast</strong>
            <p>Traffic activity may increase around the city center during peak hours.</p>
          </div>
          <span className="status-pill warning">Medium</span>
        </div>
        <div className="insight-card">
          <span className="insight-icon">☘</span>
          <div>
            <strong>Air quality forecast</strong>
            <p>Environmental conditions are expected to remain within a good range.</p>
          </div>
          <span className="status-pill online">Low risk</span>
        </div>
        <div className="insight-card">
          <span className="insight-icon">ϟ</span>
          <div>
            <strong>Energy demand forecast</strong>
            <p>A moderate increase in energy demand is expected tomorrow.</p>
          </div>
          <span className="status-pill warning">Medium</span>
        </div>
      </div>
      <p className="disclaimer">Note: These are illustrative predictions and are not generated by a connected machine-learning model.</p>
    </>
  );
}

function ReportsPage({
  engagementItems = [],
  zonesCount = 0,
  sensors = [],
  metrics = {},
}) {
  const escapeCSV = (value) => {
    const str = String(value ?? "");
    return `"${str.replaceAll('"', '""')}"`;
  };

  const formatMetric = (val, unit = "") => {
    if (val === null || val === undefined || val === "") return "N/A";
    return unit ? `${val} ${unit}` : String(val);
  };

  const exportCSV = () => {
    const rows = [
      ["Metric", "Value"],
      ["Zones Loaded", String(zonesCount)],
      ["Sensors Loaded", String(sensors.length)],
      ["Engagement Records", String(engagementItems.length)],
      [
        "Traffic Efficiency",
        formatMetric(metrics.trafficEfficiency, metrics.trafficUnit || "%"),
      ],
      [
        "Air Quality Index",
        formatMetric(metrics.airQualityIndex, metrics.airUnit || "AQI"),
      ],
      [
        "Energy Consumption",
        formatMetric(metrics.energyConsumption, metrics.energyUnit || "kWh"),
      ],
      [],
      [
        "Citoyen",
        "Zone",
        "Indice Engagement",
        "Score Ecologique",
        "Consultations",
        "Mobilite",
        "Nb Moyens Mobilite",
      ],
      ...engagementItems.map((item, index) => [
        item.nom ??
          item.nom_complet ??
          ([item.prenom, item.nom].filter(Boolean).join(" ") ||
            `Citoyen #${index + 1}`),
        item.nom_zone ?? "",
        item.indice_engagement ?? "",
        item.score_ecologique ?? item.score ?? "",
        item.nb_consultations ?? "",
        item.moyens_preferes ?? "",
        item.nb_moyens_mobilite ?? "",
      ]),
    ];

    const csv = rows.map((row) => row.map(escapeCSV).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "smart-city-report.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <SectionHeader
        title="Reports & Analytics"
        description="Review city performance indicators and export summary reports."
      />
      <div className="panel report-panel">
        <div>
          <span className="report-icon">▤</span>
          <h3>City Performance Report</h3>
          <p>
            Export a CSV summary ({zonesCount} zones, {engagementItems.length} engagement rows).
          </p>
        </div>
        <button className="primary-button" onClick={exportCSV}>
          ↓ Export CSV
        </button>
      </div>
      <div className="panel">
        <h3>Report Summary</h3>
        {sensors.length > 0 ? (
          <SensorTable rows={sensors} />
        ) : (
          <p className="muted">Aucune donnée capteur live chargée pour cette vue.</p>
        )}
      </div>
    </>
  );
}


function SettingsPage() {
  const [city, setCity] = useState("Sousse");
  const [notifications, setNotifications] = useState(true);
  const [email, setEmail] = useState("admin@smartcity.tn");
  const [saved, setSaved] = useState(false);

  return (
    <>
      <SectionHeader title="Settings" description="Manage your platform preferences." />
      <div className="panel settings-panel">
        <h3>General Settings</h3>
        <label>City name</label>
        <input value={city} onChange={(e) => { setCity(e.target.value); setSaved(false); }} />
        <label>Administrator email</label>
        <input value={email} onChange={(e) => { setEmail(e.target.value); setSaved(false); }} />
        <label className="toggle-row">
          <span>
            <strong>Notifications</strong>
            <small>Receive system and sensor alerts.</small>
          </span>
          <input type="checkbox" checked={notifications} onChange={(e) => setNotifications(e.target.checked)} />
        </label>
        <button className="primary-button" onClick={() => setSaved(true)}>
          Save changes
        </button>
        {saved && <p className="success-message">Preferences saved in this session.</p>}
      </div>
    </>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [reloadTick, setReloadTick] = useState(0);
  const [apiState, setApiState] = useState({
    status: "loading",
    error: null,
    zones: [],
    engagementItems: [],
    engagementMethode: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadBackend() {
      setApiState((prev) => ({ ...prev, status: "loading", error: null }));

      const [healthRes, zonesRes, engagementRes] = await Promise.allSettled([
        fetchHealth(),
        fetchZones(),
        fetchEngagementCarbone(10),
      ]);

      if (cancelled) return;

      const zones =
        zonesRes.status === "fulfilled"
          ? (zonesRes.value?.items ?? zonesRes.value ?? [])
          : [];
      const engagementPayload =
        engagementRes.status === "fulfilled" ? engagementRes.value : null;
      const engagementItems = Array.isArray(engagementPayload?.items)
        ? engagementPayload.items
        : [];

      const ok =
        healthRes.status === "fulfilled" ||
        zonesRes.status === "fulfilled" ||
        engagementRes.status === "fulfilled";

      const errors = [healthRes, zonesRes, engagementRes]
        .filter((r) => r.status === "rejected")
        .map((r) => r.reason?.message || "Erreur requête");

      setApiState({
        status: ok ? "ok" : "error",
        error: ok ? null : errors[0] || "API FastAPI injoignable (127.0.0.1:8000)",
        zones: Array.isArray(zones) ? zones : [],
        engagementItems,
        engagementMethode: engagementPayload?.methode ?? null,
      });
    }

    loadBackend();
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const pages = {
    Overview: (
      <Overview
        navigate={setActivePage}
        apiState={apiState}
        onRefresh={() => setReloadTick((n) => n + 1)}
      />
    ),
    "City Map": <CityMapPage zones={apiState.zones} />,
    Traffic: <TrafficPage />,
    Environment: <EnvironmentPage />,
    Energy: <EnergyPage />,
    Predictions: <PredictionsPage />,
    Reports: (
      <ReportsPage
        engagementItems={apiState.engagementItems}
        zonesCount={apiState.zones.length}
      />
    ),
    Settings: <SettingsPage />,
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; font-family: Inter, Arial, sans-serif; background: #f5f7fb; color: #17253b; }
        button, input, select { font: inherit; }
        button { cursor: pointer; }
        .app { min-height: 100vh; }
        .sidebar { position: fixed; inset: 0 auto 0 0; width: 245px; background: #10243e; color: #fff; padding: 27px 17px; display: flex; flex-direction: column; z-index: 5; }
        .brand { display: flex; align-items: center; gap: 11px; padding: 0 10px 35px; }
        .brand-logo { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 11px; background: #16b8d5; color: #10243e; font-size: 22px; font-weight: 800; }
        .brand-name { font-size: 19px; font-weight: 750; letter-spacing: -.5px; }
        .brand-name span { color: #25c4df; }
        .nav-label { color: #8294aa; font-size: 10px; font-weight: 700; letter-spacing: 1.2px; padding: 0 12px; margin: 15px 0 10px; }
        .nav-button { border: 0; background: transparent; color: #aab8c9; width: 100%; display: flex; align-items: center; gap: 13px; padding: 12px; margin: 3px 0; border-radius: 8px; text-align: left; font-size: 13px; transition: .2s; }
        .nav-button:hover { background: #203a58; color: white; }
        .nav-button.active { background: #1d3b59; color: #fff; box-shadow: inset 3px 0 #20c2dd; }
        .nav-icon { width: 20px; text-align: center; font-size: 18px; color: #48c9df; }
        .sidebar-bottom { margin-top: auto; border-top: 1px solid #29405a; padding: 18px 8px 0; color: #aab8c9; font-size: 11px; line-height: 1.6; }
        .user-profile { display: flex; align-items: center; gap: 10px; margin-top: 15px; color: white; font-size: 12px; }
        .avatar { width: 33px; height: 33px; display: grid; place-items: center; background: #28506b; border-radius: 50%; color: #6de0ef; font-weight: 700; }
        .main { margin-left: 245px; min-height: 100vh; }
        .topbar { height: 75px; padding: 0 36px; display: flex; justify-content: space-between; align-items: center; background: white; border-bottom: 1px solid #e9edf2; }
        .breadcrumb { font-size: 13px; color: #8b98a8; }
        .breadcrumb strong { color: #1b2d45; }
        .top-actions { display: flex; align-items: center; gap: 18px; }
        .date-label { color: #8995a5; font-size: 12px; }
        .notification { border: 1px solid #e8edf2; border-radius: 9px; width: 36px; height: 36px; background: white; color: #53657a; font-size: 17px; }
        .main-content { padding: 32px 36px 45px; max-width: 1600px; margin: auto; }
        .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px; gap: 12px; }
        .section-header h2 { font-size: 23px; margin: 0 0 7px; letter-spacing: -.6px; }
        .section-header p { color: #8995a5; font-size: 12px; margin: 0; }
        .header-action { font-size: 11px; color: #179b81; background: #e9f8f3; padding: 8px 12px; border-radius: 20px; }
        .metrics-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 17px; margin-bottom: 22px; }
        .metric-card, .panel { background: white; border: 1px solid #e9edf2; border-radius: 11px; }
        .metric-card { padding: 19px; min-width: 0; }
        .metric-top { display: flex; justify-content: space-between; align-items: center; }
        .metric-icon { width: 37px; height: 37px; border-radius: 9px; background: #eaf8fb; color: #10a9c5; display: grid; place-items: center; font-size: 21px; }
        .metric-subtitle { color: #a0aab7; font-size: 10px; }
        .metric-title { color: #7e8b9b; font-size: 12px; margin: 16px 0 7px; }
        .metric-card h2 { font-size: 25px; margin: 0; letter-spacing: -.7px; }
        .change { font-size: 10px; margin: 10px 0 0; }
        .positive { color: #19a486; }
        .negative { color: #df9a39; }
        .content-grid { display: grid; grid-template-columns: 1.75fr 1fr; gap: 18px; margin-bottom: 18px; }
        .bottom-grid { grid-template-columns: 1.75fr 1fr; }
        .panel { padding: 21px; margin-bottom: 18px; min-width: 0; }
        .content-grid .panel { margin-bottom: 0; }
        .panel-heading { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; gap: 12px; }
        .panel h3, .panel-heading h3 { margin: 0 0 6px; font-size: 14px; }
        .panel-heading p { margin: 0; color: #97a2af; font-size: 11px; }
        .period-label { color: #738195; background: #f5f7fa; border: 1px solid #e9edf2; border-radius: 6px; padding: 7px 10px; font-size: 10px; white-space: nowrap; }
        .chart-wrap { width: 100%; }
        .chart { width: 100%; display: block; overflow: visible; }
        .chart-labels { display: flex; justify-content: space-between; padding: 0 4%; color: #9ba6b2; font-size: 10px; }
        .status-item { display: flex; align-items: center; gap: 10px; margin: 22px 0; color: #718093; font-size: 12px; }
        .status-item strong { margin-left: auto; color: #25374d; }
        .status-dot { width: 8px; height: 8px; border-radius: 50%; }
        .green { background: #22b99a; } .yellow { background: #e8ad4a; } .red { background: #e36e72; }
        .progress-track { background: #edf1f4; height: 6px; border-radius: 10px; overflow: hidden; margin-top: 25px; }
        .progress-fill { height: 100%; background: #19b9d2; border-radius: 10px; }
        .progress-caption { font-size: 10px; color: #95a1ae; margin: 9px 0 17px; }
        .text-button { border: 0; background: none; color: #10a7c1; font-size: 11px; padding: 0; }
        .quick-action { width: 100%; border: 0; background: #f8fafc; padding: 12px; border-radius: 7px; display: flex; align-items: center; gap: 12px; text-align: left; margin: 10px 0; color: #4c5c70; font-size: 11px; }
        .quick-action span { color: #13a9c6; font-size: 17px; }
        .quick-action b { margin-left: auto; color: #9aa6b4; }
        .table-scroll { overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; text-align: left; white-space: nowrap; }
        th { color: #98a3b0; font-weight: 600; font-size: 10px; padding: 12px 10px; background: #fafbfd; }
        td { border-bottom: 1px solid #f0f2f5; padding: 13px 10px; font-size: 11px; color: #617084; }
        .sensor-id { color: #263d56; font-weight: 650; }
        .status-pill { padding: 5px 9px; border-radius: 20px; font-size: 10px; }
        .status-pill.online { background: #e9f8f2; color: #169b7b; }
        .status-pill.warning { background: #fff5e6; color: #cb8a27; }
        .status-pill.offline { background: #ffeded; color: #d45c61; }
        .map-toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; font-size: 12px; }
        .map-toolbar select { border: 1px solid #e5eaf0; border-radius: 6px; padding: 8px; color: #58697c; background: white; font-size: 11px; }
        .map-legend { display: flex; justify-content: space-between; padding-top: 15px; color: #8491a0; font-size: 11px; }
        .insight-card { display: flex; align-items: center; gap: 14px; padding: 17px 0; border-bottom: 1px solid #edf0f3; }
        .insight-icon { width: 36px; height: 36px; border-radius: 9px; background: #eaf8fb; color: #10a9c5; display: grid; place-items: center; font-size: 19px; flex-shrink: 0; }
        .insight-card strong { font-size: 12px; }
        .insight-card p { color: #8995a5; font-size: 11px; margin: 6px 0 0; }
        .insight-card .status-pill { margin-left: auto; white-space: nowrap; }
        .disclaimer { color: #8b96a3; font-size: 11px; }
        .report-panel { display: flex; justify-content: space-between; align-items: center; gap: 20px; }
        .report-icon { font-size: 25px; color: #15abc6; }
        .report-panel h3 { margin: 10px 0; }
        .report-panel p { font-size: 11px; color: #8a96a5; }
        .primary-button { background: #12aeca; color: white; border: 0; border-radius: 7px; padding: 11px 17px; font-size: 11px; font-weight: 650; }
        .primary-button:hover { background: #0b98b2; }
        .settings-panel { max-width: 650px; }
        .settings-panel label { display: block; margin: 19px 0 8px; color: #69788b; font-size: 11px; }
        .settings-panel input:not([type="checkbox"]) { width: 100%; padding: 12px; border: 1px solid #e5eaf0; border-radius: 7px; color: #34465c; outline-color: #16b8d5; }
        .toggle-row { display: flex !important; justify-content: space-between; align-items: center; gap: 15px; }
        .toggle-row strong, .toggle-row small { display: block; }
        .toggle-row small { color: #99a3af; margin-top: 5px; }
        .toggle-row input { accent-color: #12aeca; width: 17px; height: 17px; }
        .success-message { color: #169b7b; font-size: 11px; }
        @media (max-width: 1050px) {
          .sidebar { width: 205px; }
          .main { margin-left: 205px; }
          .metrics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .content-grid, .bottom-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 650px) {
          .sidebar { position: static; width: 100%; padding: 15px; }
          .brand { padding-bottom: 10px; }
          .sidebar .nav-label, .sidebar-bottom { display: none; }
          .sidebar nav { display: flex; overflow-x: auto; gap: 5px; }
          .nav-button { min-width: max-content; width: auto; }
          .main { margin-left: 0; }
          .topbar { padding: 0 18px; height: 58px; }
          .main-content { padding: 24px 16px; }
          .metrics-grid { gap: 10px; }
          .metric-card { padding: 13px; }
          .metric-card h2 { font-size: 20px; }
          .section-header { align-items: flex-start; gap: 12px; }
          .section-header h2 { font-size: 20px; }
          .date-label { display: none; }
          .report-panel { align-items: flex-start; flex-direction: column; }
        }
      `}</style>

      <div className="app">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-logo">S</div>
            <div className="brand-name">
              Smart<span>City</span>
            </div>
          </div>

          <nav>
            {navGroups.map((group) => (
              <div key={group.label}>
                <p className="nav-label">{group.label}</p>
                {group.items.map(([label, icon]) => (
                  <button
                    key={label}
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
            <div>Smart City Analytics Platform</div>
            <div className="user-profile">
              <div className="avatar">AD</div>
              <div>
                <strong>Administrator</strong>
                <br />
                <span>System Manager</span>
              </div>
            </div>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <div className="breadcrumb">
              Pages / <strong>{activePage}</strong>
            </div>
            <div className="top-actions">
              <span className="date-label">Smart City Dashboard</span>
              <button className="notification" aria-label="Notifications">
                ♧
              </button>
            </div>
          </header>
          <div className="main-content">{pages[activePage]}</div>
        </main>
      </div>
    </>
  );
}
