import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  HeartPulse,
  House,
  PackageOpen,
  Truck,
  Users,
  Download,
  Info,
} from "lucide-react";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import Loader from "../components/common/Loader";
import PageHeader from "../components/layout/PageHeader";
import DaySelector from "../components/relief/DaySelector";
import ReliefDayCard from "../components/relief/ReliefDayCard";
import ResourceCard from "../components/relief/ResourceCard";
import ResourceTable from "../components/relief/ResourceTable";
import useReliefPlan from "../hooks/useReliefPlan";
import useMessages from "../hooks/useMessages";

const resourceTypes = [
  { key: "shelter", label: "Shelter", icon: House },
  { key: "food", label: "Food & supplies", icon: PackageOpen },
  { key: "medical", label: "Medical", icon: HeartPulse },
  { key: "transport", label: "Transport", icon: Truck },
  { key: "volunteers", label: "Volunteers", icon: Users },
];
const EMPTY_DAYS = [];

function ReliefPlan() {
  const { reliefData, dataLoaded, loading, error, loadPlan, generatePlan } = useReliefPlan();
  const { messages, messagesLoaded, loading: messageLoading, error: messageError, loadMessages } = useMessages();
  useEffect(() => {
    if (!dataLoaded.plan) void loadPlan();
    if (!messagesLoaded) void loadMessages();
  }, [dataLoaded.plan, loadMessages, loadPlan, messagesLoaded]);

  const [selectedDay, setSelectedDay] = useState(1);
  const [actionError, setActionError] = useState("");
  const plan = reliefData.plan;
  const planAvailable = Array.isArray(plan?.days) && plan.days.length > 0;
  const planDays = Array.isArray(plan?.days) ? plan.days : EMPTY_DAYS;
  const sourceFactRows = useMemo(
    () =>
      (Array.isArray(plan?.sourceFacts) ? plan.sourceFacts : []).map(
        (fact, index) => {
          const evidence =
            Array.isArray(fact.evidence) && fact.evidence.length
              ? fact.evidence
              : (fact.sourceReferences || []).flatMap((reference) =>
                  Array.isArray(reference.evidence) ? reference.evidence : [],
                );
          const value =
            fact.value === null || fact.value === undefined
              ? "Unknown"
              : `${fact.isApproximate ? "Approximately " : ""}${fact.value}${fact.unit ? ` ${fact.unit}` : ""}`;
          return {
            ...fact,
            id: fact.id ?? index,
            fact: fact.resourceName || fact.category || "Reported fact",
            reportedValue: value,
            source:
              [fact.source, fact.sourceAuthority].filter(Boolean).join(" · ") ||
              "Not reported",
            sourceMessage:
              fact.messageId ||
              (fact.sourceReferences || [])
                .map((reference) => reference.messageId)
                .filter(Boolean)
                .join(", ") ||
              "Not linked",
            evidence: evidence.join(" … ") || "No supporting excerpt returned",
            confidence:
              fact.confidence === null || fact.confidence === undefined
                ? "Unknown"
                : fact.confidence,
          };
        },
      ),
    [plan],
  );
  const selectors = useMemo(
    () =>
      Array.from({ length: 5 }, (_, index) => {
        const dayNumber = index + 1;
        const record = planDays.find(
          (day) => Number(day.day ?? day.dayNumber ?? day.day_number) === dayNumber,
        );
        return {
          day: dayNumber,
          label: record?.label || `Day ${dayNumber}`,
          date: record?.date,
        };
      }),
    [planDays],
  );
  const selectedRecord = planDays.find(
    (day) => Number(day.day ?? day.dayNumber ?? day.day_number) === selectedDay,
  );

  const handleGenerate = async () => {
    setActionError("");
    try {
      await generatePlan();
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const exportPlan = () => {
    if (!plan) return;
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "relief-plan.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-content">
      <PageHeader
        eyebrow="Response coordination"
        title="Five-day relief plan"
        description="Review a day-by-day plan built from verified incoming reports and available resources."
        actionLabel="Generate plan"
        onAction={handleGenerate}
        loading={loading}
      />

      {(error || actionError) && (
        <p className="inline-error" role="alert">{actionError || error || messageError}</p>
      )}
      {messageError && !error && !actionError && (
        <p className="inline-error" role="alert">{messageError}</p>
      )}
      <div className="data-notice">
        <Info size={15} />
        No activities or allocations are pre-filled. The plan is populated only from backend-verified information.
      </div>
      {planAvailable && (
        <div className="data-notice">
          Plan status: {plan.status || "Not reported"} · Source facts:{" "}
          {typeof plan.sourceFactCount === "number"
            ? plan.sourceFactCount.toLocaleString()
            : "Unknown"}
          {plan.validation?.warnings?.length
            ? ` · ${plan.validation.warnings.length} validation warning(s)`
            : ""}
        </div>
      )}
      {planAvailable && Array.isArray(plan.planningAssumptions) && (
        <div className="data-notice">
          Planning assumptions:{" "}
          {plan.planningAssumptions.length
            ? plan.planningAssumptions.join(" ")
            : "None reported"}
        </div>
      )}
      {planAvailable && (
        <section className="surface-card">
          <div className="card-heading">
            <div>
              <h2 className="card-title">Source-backed facts</h2>
              <p className="card-description">
                These are stored reports used to inform the plan; unresolved conflicts remain visible here and in Conflict review.
              </p>
            </div>
          </div>
          <ResourceTable
            columns={[
              { key: "fact", label: "Reported fact" },
              { key: "reportedValue", label: "Value" },
              { key: "location", label: "Location" },
              { key: "source", label: "Source" },
              { key: "sourceMessage", label: "Source message" },
              { key: "evidence", label: "Supporting evidence" },
              { key: "confidence", label: "Confidence" },
            ]}
            rows={sourceFactRows}
            emptyMessage="No source facts were returned with the current plan."
          />
        </section>
      )}
      {plan?.validation && (
        <section className="surface-card">
          <h2 className="card-title">Plan validation</h2>
          <p className="card-description">
            {plan.validation.valid
              ? "The backend validated this plan."
              : "The backend has not validated this plan."}
          </p>
          {Array.isArray(plan.validation.missingInformation) &&
            plan.validation.missingInformation.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#62565F]">
                {plan.validation.missingInformation.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          {Array.isArray(plan.validation.violations) &&
            plan.validation.violations.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-red-700">
                {plan.validation.violations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
        </section>
      )}

      <section className="surface-card">
        <div className="card-heading">
          <div>
            <h2 className="card-title">Planning horizon</h2>
            <p className="card-description">Select a day to inspect its confirmed activities and allocations.</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            disabled={!planAvailable}
            onClick={exportPlan}
            title={!planAvailable ? "There is no generated plan to export yet" : "Download the current plan as JSON"}
          >
            Export plan
          </Button>
        </div>
        <DaySelector days={selectors} selectedDay={selectedDay} onSelect={setSelectedDay} />
      </section>

      {loading && !planAvailable ? (
        <Loader message="Loading the current relief plan..." />
      ) : selectedRecord ? (
        <ReliefDayCard
          day={selectedRecord.label || `Day ${selectedDay}`}
          date={selectedRecord.date}
          activities={Array.isArray(selectedRecord.activities) ? selectedRecord.activities : []}
          status={selectedRecord.status || "Pending"}
        />
      ) : (
        <EmptyState
          title={`Day ${selectedDay} has no plan data`}
          description="Load or generate a plan from verified backend information to see scheduled activities."
          icon={CalendarDays}
        />
      )}

      <section>
        <div className="card-heading">
          <div>
            <h2 className="card-title">Resource allocation</h2>
            <p className="card-description">Availability is shown only when supplied by the backend.</p>
          </div>
        </div>
        <div className="kpi-grid">
          {resourceTypes.map(({ key, label, icon }) => {
            const allocations = selectedRecord?.allocations?.[key];
            const hasRecords = Array.isArray(allocations) && allocations.length > 0;
            const units = hasRecords
              ? new Set(allocations.map((item) => item.unit || ""))
              : new Set();
            const hasKnownTotals =
              hasRecords &&
              units.size === 1 &&
              allocations.every(
                (item) =>
                  typeof item.allocated === "number" &&
                  Number.isFinite(item.allocated),
              );
            const allocated = hasKnownTotals
              ? allocations.reduce((total, item) => total + item.allocated, 0)
              : undefined;
            const unit = hasKnownTotals ? allocations[0].unit || undefined : undefined;
            return (
              <ResourceCard
                key={key}
                title={label}
                value={allocated ?? "—"}
                unit={unit}
                description={
                  hasKnownTotals
                    ? `${allocations.length} source allocation record(s)`
                    : hasRecords
                      ? "Allocation total is unknown or uses mixed units"
                      : "No allocation records returned"
                }
                icon={icon}
              />
            );
          })}
        </div>
      </section>

      <p className="text-xs text-[#756C70]">
        {messagesLoaded
          ? `${messages.length.toLocaleString()} messages are available in this workspace.`
          : messageLoading
            ? "Loading messages..."
            : "Message records have not loaded."}
      </p>
      <Button variant="outline" onClick={loadPlan} loading={loading}>
        Refresh existing plan
      </Button>
    </div>
  );
}

export default ReliefPlan;
