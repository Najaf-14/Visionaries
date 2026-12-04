import Badge from "../common/Badge";
import EmptyState from "../common/EmptyState";
import Loader from "../common/Loader";

const statusVariants = {
  unresolved: "warning",
  resolved: "success",
  rejected: "danger",
};

function hasValue(value) {
  return value !== null && value !== undefined && value !== "";
}

function SourceReferences({ title, references }) {
  if (!Array.isArray(references) || references.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold text-[#4A342F]">{title}</p>
      <div className="mt-2 space-y-2">
        {references.map((reference, index) => (
          <div
            className="rounded-lg bg-[#F5F1F1] p-3 text-xs text-[#62565F]"
            key={reference.messageId || `${reference.source || "source"}-${index}`}
          >
            <p>
              {[reference.source || "Unknown source", reference.sourceAuthority]
                .filter(Boolean)
                .join(" · ")}
              {" · Confidence: "}
              {reference.confidence ?? "Unknown"}
              {" · Report timestamp: "}
              {reference.timestamp || "Not provided"}
            </p>
            {Array.isArray(reference.evidence) && reference.evidence.length > 0 && (
              <blockquote className="mt-2 border-l-2 border-[#9F95A6] pl-3">
                {reference.evidence.join(" … ")}
              </blockquote>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ConflictLog({ conflicts = [], loading = false }) {
  return (
    <section className="surface-card">
      <div className="card-heading">
        <div>
          <h2 className="card-title">Conflict log</h2>
          <p className="card-description">
            Conflicting reports with source context and recorded decisions.
          </p>
        </div>
      </div>

      {loading && conflicts.length === 0 ? (
        <Loader message="Loading conflict records..." />
      ) : conflicts.length === 0 ? (
        <EmptyState
          title="No conflict records"
          description="Conflict details will appear after the backend returns reviewed source data."
        />
      ) : (
        <div className="space-y-4">
          {conflicts.map((conflict, index) => {
            const status = String(conflict.status || "unresolved").toLowerCase();
            const firstValue = conflict.firstReportedValue ?? conflict.oldValue;
            const otherValue = conflict.conflictingValue ?? conflict.newValue;
            const firstSource = conflict.firstSource ?? conflict.source;
            const otherSource = conflict.conflictingSource;
            const firstTimestamp = conflict.firstTimestamp ?? conflict.timestamp;
            const otherTimestamp = conflict.conflictingTimestamp;
            const title = [
              conflict.resourceName || conflict.category || "Information conflict",
              conflict.location,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <article
                key={conflict.id ?? index}
                className="rounded-xl border border-[#F0EAEA] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0B0808]">{title}</h3>
                  <Badge variant={statusVariants[status] || "default"}>
                    {conflict.status || "Status not reported"}
                  </Badge>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {hasValue(firstValue) && (
                    <p className="text-xs text-[#756C70]">
                      First reported: {String(firstValue)} {conflict.unit || ""}
                      {firstSource && ` · ${firstSource}`}
                      {conflict.firstAuthority &&
                        ` · Authority: ${conflict.firstAuthority}`}
                    </p>
                  )}
                  {hasValue(otherValue) && (
                    <p className="text-xs text-[#756C70]">
                      Conflicting report: {String(otherValue)} {conflict.unit || ""}
                      {otherSource && ` · ${otherSource}`}
                      {conflict.conflictingAuthority &&
                        ` · Authority: ${conflict.conflictingAuthority}`}
                    </p>
                  )}
                </div>

                {(firstTimestamp || otherTimestamp) && (
                  <p className="mt-2 text-xs text-[#756C70]">
                    Report timestamps: {firstTimestamp || "Not supplied"} /{" "}
                    {otherTimestamp || "Not supplied"}
                  </p>
                )}
                {(hasValue(conflict.firstConfidence) ||
                  hasValue(conflict.conflictingConfidence)) && (
                  <p className="mt-2 text-xs text-[#756C70]">
                    Extraction confidence: {conflict.firstConfidence ?? "Unknown"} /{" "}
                    {conflict.conflictingConfidence ?? "Unknown"}
                  </p>
                )}
                {hasValue(conflict.selectedValue) && (
                  <p className="mt-2 text-xs font-medium text-[#4A342F]">
                    Selected value: {String(conflict.selectedValue)}{" "}
                    {conflict.unit || ""}
                  </p>
                )}
                {hasValue(conflict.rejectedValue) && (
                  <p className="mt-2 text-xs text-[#756C70]">
                    Other reported value: {String(conflict.rejectedValue)}{" "}
                    {conflict.unit || ""}
                  </p>
                )}
                {(conflict.resolutionExplanation || conflict.resolution) && (
                  <div className="mt-3 rounded-lg bg-[#F5F1F1] p-3">
                    <p className="text-xs font-semibold text-[#4A342F]">
                      Resolution notes
                    </p>
                    <p className="mt-1 text-sm text-[#62565F]">
                      {conflict.resolutionExplanation || conflict.resolution}
                    </p>
                  </div>
                )}
                <SourceReferences
                  title="First claim sources"
                  references={conflict.firstSources}
                />
                <SourceReferences
                  title="Conflicting claim sources"
                  references={conflict.conflictingSources}
                />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default ConflictLog;
