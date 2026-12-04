function ResourceCard({
  title,
  value,
  unit = "",
  description,
  icon: Icon,
  status,
}) {
  return (
    <article className="stat-card">
      <div className="stat-topline">
        <div>
          <p className="stat-label">{title}</p>
          <div className="flex items-baseline gap-2">
            <p className="stat-value">{value ?? "—"}</p>
            {unit && <span className="text-xs text-[#756C70]">{unit}</span>}
          </div>
        </div>
        {Icon && (
          <div className="stat-icon tone-mauve">
            <Icon size={18} strokeWidth={1.8} />
          </div>
        )}
      </div>
      {description && <p className="stat-description">{description}</p>}
      {status && <p className="stat-description border-t border-[#F0EAEA] pt-3">{status}</p>}
    </article>
  );
}

export default ResourceCard;
