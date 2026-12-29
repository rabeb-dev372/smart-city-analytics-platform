export function SectionHeader({ title, description, right }) {
  return (
    <div className="section-header">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {right}
    </div>
  );
}
