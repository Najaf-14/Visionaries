import { useEffect, useMemo } from "react";
import { Activity, Clock3, Cpu, RefreshCw } from "lucide-react";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/layout/PageHeader";
import TokenSummary from "../components/trace/TokenSummary";
import TraceList from "../components/trace/TraceList";
import useTrace from "../hooks/useTrace";
import formatDate from "../utils/formatDate";

function ExecutionTrace() {
  const {
    traces,
    tokenStats,
    dataLoaded,
    loading,
    error,
    loadTraces,
    loadTokens,
  } = useTrace();
  useEffect(() => {
    if (!dataLoaded.traces) void loadTraces();
    if (!dataLoaded.tokenStats) void loadTokens();
  }, [dataLoaded.tokenStats, dataLoaded.traces, loadTokens, loadTraces]);

  const totalCalls =
    tokenStats?.totalCalls ??
    tokenStats?.total_calls ??
    (traces.length > 0 ? traces.length : undefined);
  const inputTokens = tokenStats?.inputTokens ?? tokenStats?.input_tokens;
  const outputTokens = tokenStats?.outputTokens ?? tokenStats?.output_tokens;
  const totalTokens =
    tokenStats?.totalTokens ??
    tokenStats?.total_tokens ??
    (typeof inputTokens === "number" &&
    typeof outputTokens === "number" &&
    Number.isFinite(inputTokens) &&
    Number.isFinite(outputTokens)
      ? inputTokens + outputTokens
      : undefined);

  const timeline = useMemo(
    () =>
      [...traces]
        .filter((trace) => trace.createdAt || trace.created_at || trace.timestamp)
        .sort(
          (first, second) =>
            new Date(first.createdAt || first.created_at || first.timestamp) -
            new Date(second.createdAt || second.created_at || second.timestamp),
        ),
    [traces],
  );

  const refresh = async () => {
    await Promise.all([loadTraces(), loadTokens()]);
  };

  return (
    <div className="page-content">
      <PageHeader
        eyebrow="Agent observability"
        title="Execution trace"
        description="Inspect recorded model calls, inputs, outputs, token totals, and processing order."
      />
      {error && <p className="inline-error" role="alert">{error}</p>}
      <div className="data-notice">
        <Cpu size={15} />
        This panel shows only traces returned by the backend; no model calls or token usage are fabricated.
        <Button className="ml-auto shrink-0" variant="outline" size="sm" icon={RefreshCw} loading={loading} onClick={refresh}>
          Refresh traces
        </Button>
      </div>

      <TokenSummary
        totalCalls={totalCalls}
        totalTokens={totalTokens}
        inputTokens={inputTokens}
        outputTokens={outputTokens}
        model={tokenStats?.model || tokenStats?.modelName || tokenStats?.model_name}
      />

      <div className="dashboard-columns">
        <section className="surface-card">
          <div className="card-heading">
            <div>
              <h2 className="card-title">Processing timeline</h2>
              <p className="card-description">Chronological events with server-provided timestamps</p>
            </div>
            <Clock3 size={17} className="text-[#9F95A6]" />
          </div>
          {timeline.length === 0 ? (
            <EmptyState
              title="No timeline events"
              description="Recorded execution timestamps will appear here after the API returns trace data."
              icon={Activity}
            />
          ) : (
            <div className="timeline">
              {timeline.map((trace, index) => (
                <div className="timeline-item" key={trace.id ?? index}>
                  <span className="timeline-dot" />
                  <div>
                    <p className="text-xs font-semibold">{trace.area || trace.areaTag || "Processing event"}</p>
                    <p className="mt-1 text-[11px] text-[#756C70]">
                      {formatDate(trace.createdAt || trace.created_at || trace.timestamp, { includeTime: true })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="surface-card">
          <div className="card-heading">
            <div>
              <h2 className="card-title">Execution history</h2>
              <p className="card-description">{totalCalls ?? "—"} recorded model calls</p>
            </div>
          </div>
          <p className="data-notice">
            <Cpu size={15} /> Call detail is available only when trace records include prompts and responses.
          </p>
        </section>
      </div>

      <section>
        <div className="card-heading">
          <div>
            <h2 className="card-title">Model call details</h2>
            <p className="card-description">Expand a record to review the captured input and response.</p>
          </div>
        </div>
        <TraceList traces={traces} loading={loading && !dataLoaded.traces} />
      </section>
    </div>
  );
}

export default ExecutionTrace;
