import { Activity, CheckCircle2, Clock, Info } from "lucide-react";
import Badge from "../common/Badge";

function OperationalStatus({
  status = "Awaiting verified data",
  lastUpdated,
  completedTasks,
  totalTasks,
}) {
  const hasProgress =
    Number.isFinite(completedTasks) && Number.isFinite(totalTasks) && totalTasks > 0;
  const progress = hasProgress
    ? Math.min((completedTasks / totalTasks) * 100, 100)
    : 0;

  return (
    <section className="surface-card">
      <div className="card-heading">
        <div>
          <h2 className="card-title">Operational status</h2>
          <p className="card-description">Current relief operation readiness</p>
        </div>
        <Activity size={18} className="text-[#4A342F]" aria-hidden="true" />
      </div>
      <div className="mb-4">
        <Badge variant={hasProgress ? "success" : "default"}>{status}</Badge>
      </div>
      {hasProgress ? (
        <>
          <div className="mb-2 flex justify-between text-xs">
            <span className="text-[#756C70]">Verified tasks completed</span>
            <span className="font-semibold text-[#0B0808]">{completedTasks}/{totalTasks}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </>
      ) : (
        <p className="data-notice">
          <Info size={15} /> No verified operational tasks have been provided.
        </p>
      )}
      <div className="setting-row mt-4">
        <span className="icon-label text-xs text-[#756C70]">
          <CheckCircle2 size={15} /> Completed tasks
        </span>
        <span className="text-xs font-semibold">{Number.isFinite(completedTasks) ? completedTasks : "—"}</span>
      </div>
      <div className="setting-row">
        <span className="icon-label text-xs text-[#756C70]">
          <Clock size={15} /> Last updated
        </span>
        <span className="text-xs font-semibold">{lastUpdated || "Not available"}</span>
      </div>
    </section>
  );
}

export default OperationalStatus;
