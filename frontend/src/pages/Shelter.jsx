import { useEffect, useMemo } from "react";
import { BedDouble, Building2, MapPin, Users } from "lucide-react";
import Badge from "../components/common/Badge";
import OperationalResourcePage from "../components/common/OperationalResourcePage";
import useReliefPlan from "../hooks/useReliefPlan";

const EMPTY_RECORDS = [];
const EMPTY_SUMMARY = {};

function sumNumeric(records, field) {
  if (!records.length) return undefined;
  if (records.some((record) => record.conflictStatus === "unresolved")) {
    return undefined;
  }
  const values = records.map((record) => record[field]);
  return values.every((value) => typeof value === "number" && Number.isFinite(value))
    ? values.reduce((total, value) => total + value, 0)
    : undefined;
}

function optionalNumber(value) {
  return value === null || value === undefined || value === ""
    ? undefined
    : Number.isFinite(Number(value))
      ? Number(value)
      : undefined;
}

function Shelter() {
  const { reliefData, dataLoaded, loading, error, loadResource } = useReliefPlan();
  useEffect(() => {
    if (!dataLoaded.resources.shelter) void loadResource("shelter");
  }, [dataLoaded.resources.shelter, loadResource]);

  const data = reliefData.shelter;
  const shelters = Array.isArray(data?.shelters)
    ? data.shelters
    : Array.isArray(data?.locations)
      ? data.locations
      : EMPTY_RECORDS;
  const summary = data?.summary || EMPTY_SUMMARY;
  const totals = useMemo(() => {
    const capacity =
      summary.totalCapacity === undefined
        ? sumNumeric(shelters, "capacity")
        : optionalNumber(summary.totalCapacity);
    const occupied =
      summary.occupiedCapacity === undefined
        ? sumNumeric(shelters, "occupied")
        : optionalNumber(summary.occupiedCapacity);
    const available =
      summary.availableCapacity === undefined
        ? Number.isFinite(capacity) && Number.isFinite(occupied)
          ? Math.max(capacity - occupied, 0)
          : undefined
        : optionalNumber(summary.availableCapacity);
    const utilization =
      summary.utilization === undefined
        ? Number.isFinite(capacity) && capacity > 0 && Number.isFinite(occupied)
          ? Math.round((occupied / capacity) * 100)
          : undefined
        : optionalNumber(summary.utilization);
    return { capacity, occupied, available, utilization };
  }, [summary, shelters]);

  const rows = shelters.map((shelter, index) => {
    const capacity = optionalNumber(shelter.capacity);
    const allocated = optionalNumber(shelter.allocated);
    const occupied = optionalNumber(shelter.occupied ?? shelter.occupiedCapacity);
    const required = optionalNumber(
      shelter.required ??
        (shelter.recordType === "requirement" ? shelter.value : undefined),
    );
    const utilization =
      capacity !== undefined && capacity > 0 && occupied !== undefined
        ? Math.min(Math.round((occupied / capacity) * 100), 100)
        : null;
    return {
      ...shelter,
      id: shelter.id ?? index,
      shelterName: shelter.name || shelter.shelterName || "—",
      location: shelter.location || shelter.address || "—",
      shelterType: shelter.type || shelter.shelterType || "—",
      capacity: capacity !== undefined ? capacity.toLocaleString() : "—",
      allocated: allocated !== undefined ? allocated.toLocaleString() : "—",
      requirement: required !== undefined
        ? `${shelter.isApproximate ? "Approximately " : ""}${required.toLocaleString()}${shelter.unit ? ` ${shelter.unit}` : ""}`
        : "—",
      occupied: occupied !== undefined ? occupied.toLocaleString() : "—",
      sourceEvidence: [
        shelter.source,
        ...(Array.isArray(shelter.evidence) ? shelter.evidence : []),
      ]
        .filter(Boolean)
        .join(" — ") || "Not reported",
      statusLabel: shelter.conflictStatus
        ? "Conflicting report"
        : shelter.status || "Not reported",
      utilization,
    };
  });

  return (
    <OperationalResourcePage
      title="Shelter management"
      description="Review verified shelter locations, capacity reports, and current occupancy."
      loading={loading}
      error={error}
      onRefresh={() => loadResource("shelter")}
      stats={[
        { title: "Total capacity", value: totals.capacity?.toLocaleString(), icon: BedDouble },
        {
          title: "Reported shelter need",
          value:
            typeof summary.required === "number"
              ? `${summary.requiredIsApproximate ? "≈" : ""}${summary.required.toLocaleString()}`
              : undefined,
          unit: summary.requiredUnit,
          icon: Users,
        },
        { title: "Occupied capacity", value: totals.occupied?.toLocaleString(), icon: Users },
        { title: "Available capacity", value: totals.available?.toLocaleString(), icon: Building2 },
        { title: "Utilization", value: totals.utilization === undefined ? undefined : `${totals.utilization}%`, icon: MapPin },
      ]}
      columns={[
        { key: "shelterName", label: "Shelter" },
        { key: "location", label: "Location" },
        { key: "shelterType", label: "Type" },
        { key: "capacity", label: "Capacity" },
        { key: "allocated", label: "Allocated" },
        { key: "requirement", label: "Reported need" },
        { key: "occupied", label: "Occupied" },
        { key: "sourceEvidence", label: "Source / evidence" },
        {
          key: "utilization",
          label: "Utilization",
          render: (value) =>
            value === null ? (
              "—"
            ) : (
              <span className="flex min-w-24 items-center gap-2">
                <span className="progress-track"><span className="progress-fill block" style={{ width: `${value}%` }} /></span>
                <span>{value}%</span>
              </span>
            ),
        },
        {
          key: "statusLabel",
          label: "Status",
          render: (value) => (
            <Badge variant={value === "Conflicting report" ? "warning" : value.toLowerCase() === "open" ? "success" : "default"}>
              {value}
            </Badge>
          ),
        },
      ]}
      rows={rows}
      emptyMessage="No verified shelter locations or capacity reports are available."
    />
  );
}

export default Shelter;
