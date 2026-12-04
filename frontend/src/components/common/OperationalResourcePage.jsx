import { Info } from "lucide-react";
import PageHeader from "../layout/PageHeader";
import ResourceCard from "../relief/ResourceCard";
import ResourceTable from "../relief/ResourceTable";

function OperationalResourcePage({
  eyebrow = "Verified operations",
  title,
  description,
  stats = [],
  columns = [],
  rows = [],
  emptyMessage,
  error,
  loading = false,
  onRefresh,
  children,
}) {
  return (
    <div className="page-content">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actionLabel="Refresh records"
        onAction={onRefresh}
        actionDisabled={!onRefresh}
        loading={loading}
      />

      {error && <p className="inline-error" role="alert">{error}</p>}

      <p className="data-notice">
        <Info size={15} aria-hidden="true" />
        This view only displays records returned by the connected backend. Missing values are left blank rather than estimated.
      </p>

      <div className="kpi-grid">
        {stats.map((stat) => (
          <ResourceCard
            key={stat.title}
            title={stat.title}
            value={stat.value ?? "—"}
            unit={stat.unit}
            description={
              stat.description ||
              (stat.value === undefined || stat.value === null
                ? "No verified value reported"
                : "Reported by backend")
            }
            icon={stat.icon}
          />
        ))}
      </div>

      {children}

      <ResourceTable
        title={title === "Shelter management" ? "Shelter locations" : `${title} records`}
        columns={columns}
        rows={rows}
        emptyMessage={emptyMessage || "No verified records have been received yet."}
        loading={loading}
      />
    </div>
  );
}

export default OperationalResourcePage;
