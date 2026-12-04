import { useEffect, useMemo } from "react";
import { Boxes, PackageCheck, PackageOpen, Truck } from "lucide-react";
import Badge from "../components/common/Badge";
import OperationalResourcePage from "../components/common/OperationalResourcePage";
import ResourceChart from "../components/charts/ResourceChart";
import useReliefPlan from "../hooks/useReliefPlan";

const EMPTY_RECORDS = [];

function Food() {
  const { reliefData, dataLoaded, loading, error, loadResource } = useReliefPlan();
  useEffect(() => {
    if (!dataLoaded.resources.food) void loadResource("food");
  }, [dataLoaded.resources.food, loadResource]);

  const data = reliefData.food;
  const items = Array.isArray(data?.items)
    ? data.items
    : Array.isArray(data?.inventory)
      ? data.inventory
      : Array.isArray(data?.supplies)
        ? data.supplies
        : EMPTY_RECORDS;
  const summary = data?.summary || {};
  const categories = useMemo(() => {
    if (Array.isArray(data?.categories)) {
      return data.categories
        .filter((item) => item.category || item.resource)
        .map((item) => ({
          resource: item.category || item.resource,
          available:
            item.available ?? item.inStock,
          allocated: item.allocated,
        }))
        .filter(
          (item) =>
            typeof item.available === "number" &&
            Number.isFinite(item.available) &&
            typeof item.allocated === "number" &&
            Number.isFinite(item.allocated),
        );
    }

    return items
      .filter((item) => item.category)
      .map((item) => ({
        resource: item.category,
        available: item.available ?? item.quantity,
        allocated: item.allocated,
      }))
      .filter(
        (item) =>
          typeof item.available === "number" &&
          Number.isFinite(item.available) &&
          typeof item.allocated === "number" &&
          Number.isFinite(item.allocated),
      );
  }, [data, items]);

  const rows = items.map((item, index) => {
    const rawQuantity = item.available ?? item.quantity ?? item.inStock;
    const rawAllocated = item.allocated;
    const rawRequired = item.required ?? (
      item.recordType === "requirement" ? item.value : undefined
    );
    const quantity =
      typeof rawQuantity === "number" ? rawQuantity : Number.NaN;
    const allocated =
      typeof rawAllocated === "number" ? rawAllocated : Number.NaN;
    const threshold = Number(item.lowStockThreshold ?? item.low_stock_threshold);
    const status =
      item.status ||
      (Number.isFinite(quantity) && Number.isFinite(threshold) && quantity <= threshold
        ? "Low stock"
        : undefined);
    return {
      ...item,
      id: item.id ?? index,
      category: item.resourceName || item.name || item.category || "—",
      available: Number.isFinite(quantity) ? quantity.toLocaleString() : "—",
      required:
        typeof rawRequired === "number" && Number.isFinite(rawRequired)
          ? `${item.isApproximate ? "Approximately " : ""}${rawRequired.toLocaleString()}${item.unit ? ` ${item.unit}` : ""}`
          : "—",
      allocated: Number.isFinite(allocated) ? allocated.toLocaleString() : "—",
      sourceEvidence: [
        item.source,
        ...(Array.isArray(item.evidence) ? item.evidence : []),
      ]
        .filter(Boolean)
        .join(" — ") || "Not reported",
      distributionStatus: item.distributionStatus || item.distribution_status || "Not reported",
      stockStatus: item.conflictStatus
        ? "Conflicting report"
        : status || "Not reported",
    };
  });

  return (
    <OperationalResourcePage
      title="Food & supplies"
      description="Track reported food inventory, allocations, and distribution progress."
      loading={loading}
      error={error}
      onRefresh={() => loadResource("food")}
      stats={[
        { title: "Food packages", value: summary.foodPackages ?? summary.packageCount, icon: Boxes },
        { title: "Reported requirement", value: summary.requiredPackages, unit: summary.requiredUnit, icon: PackageCheck },
        { title: "Available stock", value: summary.availableStock, unit: summary.unit, icon: PackageOpen },
        { title: "Allocated supplies", value: summary.allocatedSupplies ?? summary.allocated, unit: summary.unit, icon: PackageCheck },
        { title: "Remaining stock", value: summary.remainingStock, unit: summary.unit, icon: PackageOpen },
        { title: "Established shortage", value: summary.shortage, unit: summary.shortageUnit, icon: Truck },
        { title: "Distributions", value: summary.distributions ?? summary.distributionCount, icon: Truck },
      ]}
      columns={[
        { key: "category", label: "Category / item" },
        { key: "available", label: "Available" },
        { key: "required", label: "Reported requirement" },
        { key: "allocated", label: "Allocated" },
        { key: "sourceEvidence", label: "Source / evidence" },
        {
          key: "stockStatus",
          label: "Stock",
          render: (value) => (
            <Badge variant={value === "Low stock" || value === "Conflicting report" ? "warning" : value === "Not reported" ? "default" : "success"}>
              {value}
            </Badge>
          ),
        },
        { key: "distributionStatus", label: "Distribution status" },
      ]}
      rows={rows}
      emptyMessage="No verified food inventory or distribution records are available."
    >
      <ResourceChart data={categories} />
    </OperationalResourcePage>
  );
}

export default Food;
