function Badge({ children, variant = "default" }) {
  const styles = {
    default: "badge-muted",
    success: "badge-success",
    warning: "badge-warning",
    danger: "badge-danger",
    info: "badge-info",
    purple: "badge-plum",
    critical: "badge-danger",
    resolved: "badge-success",
    rejected: "badge-muted",
    received: "badge-info",
    processing: "badge-warning",
    processed: "badge-success",
    failed: "badge-danger",
  };

  return (
    <span
      className={`status-badge ${styles[variant] || styles.default}`}
    >
      {children}
    </span>
  );
}

export default Badge;
