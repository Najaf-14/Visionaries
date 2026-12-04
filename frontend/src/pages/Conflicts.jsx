import { useEffect } from "react";
import { AlertTriangle, CheckCheck, CircleDashed, RefreshCw, XCircle } from "lucide-react";
import Button from "../components/common/Button";
import StatCard from "../components/dashboard/StatCard";
import ConflictLog from "../components/trace/ConflictLog";
import PageHeader from "../components/layout/PageHeader";
import useTrace from "../hooks/useTrace";

function Conflicts() {
  const { conflicts, dataLoaded, loading, error, loadConflicts } = useTrace();
  useEffect(() => {
    if (!dataLoaded.conflicts) void loadConflicts();
  }, [dataLoaded.conflicts, loadConflicts]);

  const countByStatus = (status) =>
    conflicts.filter((conflict) => String(conflict.status || "").toLowerCase() === status).length;
  const conflictsLoaded = dataLoaded.conflicts;

  return (
    <div className="page-content">
      <PageHeader
        eyebrow="Information integrity"
        title="Conflict review"
        description="Compare conflicting reports, source authority, uncertainty, and recorded resolutions."
      />
      {error && <p className="inline-error" role="alert">{error}</p>}
      <div className="data-notice">
        <AlertTriangle size={15} />
        No source is preferred by this interface. Conflict decisions must be returned with provenance by the backend.
        <Button className="ml-auto shrink-0" variant="outline" size="sm" icon={RefreshCw} loading={loading} onClick={loadConflicts}>
          Refresh
        </Button>
      </div>
      <div className="kpi-grid">
        <StatCard title="Total conflicts" value={conflictsLoaded ? conflicts.length : "—"} description="Verified conflict records" icon={AlertTriangle} color="rose" index={0} />
        <StatCard title="Unresolved" value={conflictsLoaded ? countByStatus("unresolved") : "—"} description="Awaiting review" icon={CircleDashed} color="mauve" index={1} />
        <StatCard title="Resolved" value={conflictsLoaded ? countByStatus("resolved") : "—"} description="Resolution recorded" icon={CheckCheck} color="green" index={2} />
        <StatCard title="Rejected" value={conflictsLoaded ? countByStatus("rejected") : "—"} description="Rejected or outdated information" icon={XCircle} color="brown" index={3} />
      </div>
      <ConflictLog conflicts={conflicts} loading={loading && !conflictsLoaded} />
    </div>
  );
}

export default Conflicts;
