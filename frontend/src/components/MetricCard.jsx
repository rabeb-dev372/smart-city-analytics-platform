export function MetricCard({ icon, title, value, change, positive = true, subtitle }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span className="metric-icon">{icon}</span>
        {subtitle && <span className="metric-subtitle">{subtitle}</span>}
      </div>
      <p className="metric-title">{title}</p>
      <h2>{value}</h2>
      {change && <p className={positive ? "change positive" : "change negative"}>{change}</p>}
    </div>
  );
}
