import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, ChevronUp, Cpu } from "lucide-react";
import Badge from "../common/Badge";

function TraceCard({ trace }) {
  const [expanded, setExpanded] = useState(false);
  const reduceMotion = useReducedMotion();

  if (!trace) return null;
  const durationMs = trace.durationMs ?? trace.duration_ms;
  const duration =
    typeof durationMs === "number" && Number.isFinite(durationMs)
      ? `${(durationMs / 1000).toFixed(2)} s`
      : "—";

  return (
    <article className="surface-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#F5F1F1] p-3 text-[#4A342F]">
            <Cpu size={20} />
          </div>

          <div>
            <h3 className="card-title">
              Call #{trace.callNumber ?? trace.call_number ?? "—"}
            </h3>

            <p className="mt-1 text-xs text-[#756C70]">
              {trace.area || trace.areaTag || "Processing area unavailable"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">{trace.model || "Unknown model"}</Badge>
            {trace.status && (
              <Badge variant={trace.status === "completed" ? "success" : "warning"}>
                {trace.status}
              </Badge>
            )}
          </div>

          <button
          type="button"
            onClick={() => setExpanded(!expanded)}
          className="icon-button"
            aria-label={expanded ? "Collapse details" : "Expand details"}
          aria-expanded={expanded}
          >
            {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-[#F0EAEA] pt-4 sm:grid-cols-4">
        <div>
          <p className="text-xs text-[#756C70]">Input Tokens</p>
          <p className="mt-1 font-semibold text-[#0B0808]">
            {trace.inputTokens ?? trace.input_tokens ?? "—"}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#756C70]">Output Tokens</p>
          <p className="mt-1 font-semibold text-[#0B0808]">
            {trace.outputTokens ?? trace.output_tokens ?? "—"}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#756C70]">Total Tokens</p>
          <p className="mt-1 font-semibold text-[#0B0808]">
            {trace.totalTokens ?? trace.total_tokens ?? "—"}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#756C70]">Duration</p>
          <p className="mt-1 font-semibold text-[#0B0808]">{duration}</p>
        </div>
      </div>

      <AnimatePresence initial={false}>
      {expanded && (
        <motion.div
          className="space-y-4 border-t border-[#F0EAEA] pt-4"
          initial={reduceMotion ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
        >
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#756C70]">
              Input prompt
            </p>
            <pre className="trace-pre">
              {trace.input || trace.prompt || "No input recorded."}
            </pre>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#756C70]">
              Model response
            </p>
            <pre className="trace-pre">
              {trace.output || trace.response || "No response recorded."}
            </pre>
          </div>
          {trace.error && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#756C70]">
                Error
              </p>
              <pre className="trace-pre">{trace.error}</pre>
            </div>
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </article>
  );
}

export default TraceCard;
