import { useEffect, useMemo } from "react";
import { Activity, HeartPulse, Package, Siren } from "lucide-react";
import Badge from "../components/common/Badge";
import OperationalResourcePage from "../components/common/OperationalResourcePage";
import useReliefPlan from "../hooks/useReliefPlan";

const EMPTY_RECORDS = [];

function Medical() {
  const { reliefData, dataLoaded, loading, error, loadResource } = useReliefPlan();
  useEffect(() => {
    if (!dataLoaded.resources.medical) void loadResource("medical");
  }, [dataLoaded.resources.medical, loadResource]);

  const data = reliefData.medical;
  const supplies = Array.isArray(data?.supplies) ? data.supplies : EMPTY_RECORDS;
  const teams = Array.isArray(data?.teams) ? data.teams : EMPTY_RECORDS;
  const requests = Array.isArray(data?.requests) ? data.requests : EMPTY_RECORDS;
  const records = useMemo(
    () => [
      ...supplies.map((item) => ({ ...item, recordType: "Supply" })),
      ...teams.map((item) => ({ ...item, recordType: "Team" })),
      ...requests.map((item) => ({ ...item, recordType: "Request" })),
    ],
    [supplies, teams, requests],
  );
  const summary = data?.summary || {};

  const rows = records.map((record, index) => {
    const priority = record.priority || record.urgency || "Not reported";
    const priorityVariant =
      String(priority).toLowerCase() === "critical"
        ? "critical"
        : String(priority).toLowerCase() === "high"
          ? "danger"
          : "default";
    return {
      ...record,
      id: record.id ?? index,
      recordType: record.recordType,
      item: record.name || record.item || record.request || "—",
      quantity:
        record.required ?? record.available ?? record.allocated ?? record.value ?? "—",
      location: record.location || record.area || "—",
      priorityLabel: priority,
      status: record.status || "Not reported",
      priorityVariant,
    };
  });

  return (
    <OperationalResourcePage
      title="Medical response"
      description="Monitor confirmed medical supplies, response teams, and reported requests."
      loading={loading}
      error={error}
      onRefresh={() => loadResource("medical")}
      stats={[
        { title: "Medical supplies", value: summary.availableSupplies ?? summary.supplies, icon: Package },
        { title: "Medical teams", value: summary.medicalTeams ?? summary.teams, icon: HeartPulse },
        {
          title: "Reported medical need",
          value:
            typeof summary.required === "number"
              ? `${summary.requiredIsApproximate ? "≈" : ""}${summary.required.toLocaleString()}`
              : undefined,
          unit: summary.requiredUnit,
          icon: Siren,
        },
        {
          title: "Requirement reports",
          value: dataLoaded.resources.medical ? requests.length : undefined,
          icon: Activity,
        },
      ]}
      columns={[
        { key: "recordType", label: "Record" },
        { key: "item", label: "Supply / team / request" },
        { key: "quantity", label: "Quantity" },
        { key: "location", label: "Location" },
        {
          key: "priorityLabel",
          label: "Priority",
          render: (value, row) => <Badge variant={row.priorityVariant}>{value}</Badge>,
        },
        {
          key: "status",
          label: "Status",
          render: (value) => <Badge variant={String(value).toLowerCase() === "active" ? "success" : "default"}>{value}</Badge>,
        },
      ]}
      rows={rows}
      emptyMessage="No verified medical supply, team, or request records are available."
    />
  );
}

export default Medical;
