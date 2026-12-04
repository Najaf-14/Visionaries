import TraceCard from "./TraceCard";
import EmptyState from "../common/EmptyState";
import Loader from "../common/Loader";

function TraceList({ traces = [], loading = false }) {
  if (loading && traces.length === 0) {
    return <Loader message="Loading execution traces..." />;
  }

  if (traces.length === 0) {
    return (
      <EmptyState
        title="No execution traces"
        description="AI model execution details will appear here when processing begins."
      />
    );
  }

  return (
    <div className="page-content">
      {traces.map((trace, index) => (
        <TraceCard
          key={trace.id ?? trace.callNumber ?? trace.call_number ?? index}
          trace={trace}
        />
      ))}
    </div>
  );
}

export default TraceList;
