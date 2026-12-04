import { useEffect, useMemo } from "react";
import { MapPin, Route, Truck, UserRound } from "lucide-react";
import Badge from "../components/common/Badge";
import OperationalResourcePage from "../components/common/OperationalResourcePage";
import useReliefPlan from "../hooks/useReliefPlan";

const EMPTY_RECORDS = [];

function Transport() {
  const { reliefData, dataLoaded, loading, error, loadResource } = useReliefPlan();
  useEffect(() => {
    if (!dataLoaded.resources.transport) void loadResource("transport");
  }, [dataLoaded.resources.transport, loadResource]);

  const data = reliefData.transport;
  const vehicles = Array.isArray(data?.vehicles) ? data.vehicles : EMPTY_RECORDS;
  const routes = Array.isArray(data?.routes) ? data.routes : EMPTY_RECORDS;
  const sourceReports = Array.isArray(data?.sourceReports)
    ? data.sourceReports
    : EMPTY_RECORDS;
  const records = useMemo(
    () =>
      sourceReports.length
        ? sourceReports.map((report) => ({
            ...report,
            recordType:
              report.recordType === "available_resource"
                ? "Available resource"
                : report.recordType === "requirement"
                  ? "Requirement"
                  : report.recordType === "allocation"
                    ? "Allocation"
                    : report.recordType || "Reported fact",
          }))
        : [
            ...vehicles.map((vehicle) => ({ ...vehicle, recordType: "Vehicle" })),
            ...routes.map((route) => ({ ...route, recordType: "Route" })),
          ],
    [sourceReports, vehicles, routes],
  );
  const summary = data?.summary || {};

  const rows = records.map((record, index) => {
    const status =
      record.operationalStatus ||
      (record.conflictStatus ? "Conflicting report" : null) ||
      record.status ||
      record.availability ||
      "Not reported";
    const quantity = record.available ?? record.required ?? record.allocated ?? record.value;
    return {
      ...record,
      id: record.id ?? index,
      recordType: record.recordType,
      vehicle:
        record.vehicle ||
        record.vehicleName ||
        record.resourceName ||
        record.resourceType ||
        record.name ||
        record.category ||
        "—",
      route: record.route || record.routeName || record.originDestination || "—",
      destination: record.destination || record.deliveryLocation || "—",
      driver: record.driver || record.driverName || "—",
      assignment: record.assignment || record.assignedTo || "—",
      quantity:
        typeof quantity === "number" && Number.isFinite(quantity)
          ? `${quantity.toLocaleString()}${record.unit ? ` ${record.unit}` : ""}`
          : "—",
      sourceEvidence: [
        record.source,
        ...(Array.isArray(record.evidence) ? record.evidence : []),
      ]
        .filter(Boolean)
        .join(" — ") || "Not reported",
      routeStatus: status,
    };
  });

  return (
    <OperationalResourcePage
      title="Transport management"
      description="Review reported vehicles, assignments, routes, and delivery destinations."
      loading={loading}
      error={error}
      onRefresh={() => loadResource("transport")}
      stats={[
        { title: "Available vehicles", value: summary.availableVehicles, icon: Truck },
        { title: "Required vehicles", value: summary.requiredVehicles, icon: Truck },
        { title: "Operational vehicles", value: summary.operationalVehicles, icon: Truck },
        { title: "Out of service reports", value: summary.outOfServiceVehicles, icon: Truck },
        { title: "Assigned vehicles", value: summary.assignedVehicles, icon: UserRound },
        {
          title: "Routes reported",
          value: dataLoaded.resources.transport
            ? summary.routes ?? routes.length
            : undefined,
          icon: Route,
        },
        { title: "Delivery locations", value: summary.deliveryLocations, icon: MapPin },
      ]}
      columns={[
        { key: "recordType", label: "Record" },
        { key: "vehicle", label: "Vehicle" },
        { key: "quantity", label: "Reported quantity" },
        { key: "sourceEvidence", label: "Source / evidence" },
        { key: "route", label: "Route" },
        { key: "destination", label: "Delivery location" },
        { key: "driver", label: "Driver" },
        { key: "assignment", label: "Assignment" },
        {
          key: "routeStatus",
          label: "Status",
          render: (value) => (
            <Badge variant={value === "Out of service" || value === "Conflicting report" ? "warning" : String(value).toLowerCase() === "available" || String(value).toLowerCase() === "operational" || String(value).toLowerCase() === "complete" ? "success" : "default"}>
              {value}
            </Badge>
          ),
        },
      ]}
      rows={rows}
      emptyMessage="No verified vehicles, assignments, or transport routes are available."
    />
  );
}

export default Transport;
