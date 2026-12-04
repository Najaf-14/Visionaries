import { useEffect, useMemo } from "react";
import { MapPinned, Sun, Users, UserRoundCheck, Moon } from "lucide-react";
import Badge from "../components/common/Badge";
import OperationalResourcePage from "../components/common/OperationalResourcePage";
import ResourceCard from "../components/relief/ResourceCard";
import { VOLUNTEER_SHIFT_TYPES } from "../utils/constants";
import useReliefPlan from "../hooks/useReliefPlan";

const EMPTY_RECORDS = [];

const shiftIcons = {
  Morning: Sun,
  Afternoon: Sun,
  Night: Moon,
};

function VolunteerShifts() {
  const { reliefData, dataLoaded, loading, error, loadResource } = useReliefPlan();
  useEffect(() => {
    if (!dataLoaded.resources.volunteers) void loadResource("volunteers");
  }, [dataLoaded.resources.volunteers, loadResource]);

  const data = reliefData.volunteers;
  const shifts = Array.isArray(data?.shifts)
    ? data.shifts
    : Array.isArray(data?.volunteerShifts)
      ? data.volunteerShifts
      : EMPTY_RECORDS;
  const volunteers = Array.isArray(data?.volunteers) ? data.volunteers : EMPTY_RECORDS;
  const sourceReports = Array.isArray(data?.sourceReports)
    ? data.sourceReports
    : EMPTY_RECORDS;
  const records = sourceReports.length
    ? sourceReports
    : shifts.length
      ? shifts
      : volunteers;
  const summary = data?.summary || {};

  const shiftSummary = useMemo(
    () =>
      VOLUNTEER_SHIFT_TYPES.map((shift) => {
        const hasRecords = shifts.length > 0;
        const count = hasRecords
          ? shifts.filter((record) => String(record.shift || record.shiftType || "").toLowerCase() === shift.toLowerCase()).length
          : undefined;
        const Icon = shiftIcons[shift];
        return { shift, count, Icon };
      }),
    [shifts],
  );

  const rows = records.map((record, index) => {
    const quantity =
      record.available ?? record.required ?? record.allocated ?? record.value;
    return {
      ...record,
      id: record.id ?? index,
      volunteer:
        record.volunteer ||
        record.volunteerName ||
        record.resourceName ||
        record.name ||
        record.resourceType ||
        record.category ||
        "—",
      quantity:
        typeof quantity === "number" && Number.isFinite(quantity)
          ? `${quantity.toLocaleString()}${record.unit ? ` ${record.unit}` : ""}`
          : "—",
      role: record.role || "—",
      shift: record.shift || record.shiftType || "—",
      assignedArea: record.assignedArea || record.area || "—",
      sourceEvidence: [
        record.source,
        ...(Array.isArray(record.evidence) ? record.evidence : []),
      ]
        .filter(Boolean)
        .join(" — ") || "Not reported",
      status: record.conflictStatus
        ? "Conflicting report"
        : record.status || "Not reported",
    };
  });

  return (
    <OperationalResourcePage
      title="Volunteer shifts"
      description="Coordinate reported volunteer availability, roles, assigned areas, and shifts."
      loading={loading}
      error={error}
      onRefresh={() => loadResource("volunteers")}
      stats={[
        { title: "Reported requirement", value: summary.requiredVolunteers, unit: "volunteers", icon: Users },
        { title: "Assigned volunteers", value: summary.assignedVolunteers ?? summary.assigned, icon: UserRoundCheck },
        { title: "Available volunteers", value: summary.availableVolunteers ?? summary.available, icon: MapPinned },
        { title: "Unassigned requirement", value: summary.unassignedRequirements, unit: "volunteers", icon: Users },
        {
          title: "Shift records",
          value: dataLoaded.resources.volunteers
            ? summary.shiftCount ?? shifts.length
            : undefined,
          icon: Sun,
        },
      ]}
      columns={[
        { key: "volunteer", label: "Volunteer / resource" },
        { key: "quantity", label: "Reported quantity" },
        { key: "role", label: "Role" },
        { key: "shift", label: "Shift" },
        { key: "assignedArea", label: "Assigned area" },
        { key: "sourceEvidence", label: "Source / evidence" },
        {
          key: "status",
          label: "Status",
          render: (value) => (
            <Badge variant={value === "Conflicting report" ? "warning" : String(value).toLowerCase() === "assigned" ? "success" : "default"}>
              {value}
            </Badge>
          ),
        },
      ]}
      rows={rows}
      emptyMessage="No verified volunteer assignments or shift records are available."
    >
      <section>
        <div className="card-heading">
          <div>
            <h2 className="card-title">Shift schedule</h2>
            <p className="card-description">Counts are derived from returned shift records only.</p>
          </div>
        </div>
        <div className="kpi-grid">
          {shiftSummary.map(({ shift, count, Icon }) => (
            <ResourceCard
              key={shift}
              title={`${shift} shift`}
              value={count === undefined ? "—" : count}
              description={count === undefined ? "Awaiting shift records" : "Volunteer records"}
              icon={Icon}
            />
          ))}
          <ResourceCard
            title="Area assignments"
            value={summary.assignedAreas ?? "—"}
            description="Awaiting verified locations"
            icon={MapPinned}
          />
        </div>
      </section>
    </OperationalResourcePage>
  );
}

export default VolunteerShifts;
