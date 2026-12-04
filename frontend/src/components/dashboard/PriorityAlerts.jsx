import { AlertTriangle, ArrowRight } from "lucide-react";

function PriorityAlerts({ alerts = [], onViewAll }) {
  const priorityVariants = {
    critical: "critical",
    high: "danger",
    medium: "warning",
    low: "default",
    unresolved: "warning",
  };

  return (
    <section className="surface-card">
      <div className="card-heading">
        <div>
          <h2 className="card-title">Priority alerts</h2>
          <p className="card-description">Verified issues that may need attention</p>
        </div>
        <AlertTriangle size={21} className="text-[#A36F78]" />
      </div>

      {alerts.length === 0 ? (
        <EmptyState
          title="No verified alerts"
          description="Alerts will appear when incoming information has been reviewed."
          icon={AlertTriangle}
        />
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex items-start gap-3 rounded-xl border border-[#F0EAEB] bg-[#FAF8F8] p-4"
            >
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-[#0B0808]">
                  {alert.title}
                </h4>

                <p className="text-xs text-[#756C70] mt-1">
                  {alert.description}
                </p>

                {alert.source && (
                  <p className="text-[11px] text-[#9F95A6] mt-2">
                    Source: {alert.source}
                  </p>
                )}
              </div>

              <Badge variant={priorityVariants[String(alert.priority || "").toLowerCase()] || "default"}>
                {alert.priority || "Unknown"}
              </Badge>
            </div>
          ))}
        </div>
      )}

      {onViewAll && (
        <button
          type="button"
          onClick={onViewAll}
          className="flex items-center gap-2 text-sm text-[#4A342F] font-semibold mt-5 hover:gap-3 transition-all"
        >
          View all alerts
          <ArrowRight size={16} />
        </button>
      )}
    </section>
  );
}

import Badge from "../common/Badge";
import EmptyState from "../common/EmptyState";

export default PriorityAlerts;
