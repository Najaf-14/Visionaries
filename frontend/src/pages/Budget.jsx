import { useEffect, useMemo } from "react";
import { Banknote, CircleDollarSign, Wallet, ChartNoAxesCombined } from "lucide-react";
import BudgetChart from "../components/charts/BudgetChart";
import OperationalResourcePage from "../components/common/OperationalResourcePage";
import formatCurrency from "../utils/formatCurrency";
import useReliefPlan from "../hooks/useReliefPlan";

const EMPTY_RECORDS = [];
const EMPTY_SUMMARY = {};

function numericValue(value) {
  if (value === null || value === undefined || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function Budget() {
  const { reliefData, dataLoaded, loading, error, loadResource } = useReliefPlan();
  useEffect(() => {
    if (!dataLoaded.resources.budget) void loadResource("budget");
  }, [dataLoaded.resources.budget, loadResource]);

  const data = reliefData.budget;
  const summary = data?.summary || EMPTY_SUMMARY;
  const currency = data?.currency || null;
  const allocations = Array.isArray(data?.categories)
    ? data.categories
    : Array.isArray(data?.allocations)
      ? data.allocations
      : EMPTY_RECORDS;
  const sourceReports = Array.isArray(data?.sourceReports)
    ? data.sourceReports
    : allocations;
  const totals = useMemo(() => {
    const total = numericValue(summary.totalBudget);
    const allocated = numericValue(summary.allocatedBudget);
    const remaining =
      summary.remainingBudget !== undefined
        ? numericValue(summary.remainingBudget)
        : summary.remaining !== undefined
          ? numericValue(summary.remaining)
          : total !== undefined && allocated !== undefined
            ? total - allocated
            : undefined;
    const utilization =
      summary.utilization !== undefined
        ? numericValue(summary.utilization)
        : total > 0 && allocated !== undefined
          ? Math.round((allocated / total) * 100)
          : undefined;
    return { total, allocated, remaining, utilization };
  }, [summary]);

  const chartData = allocations
    .map((item) => ({
      category: item.category || item.name,
      amount: numericValue(item.amount ?? item.allocated ?? item.expenditure),
    }))
    .filter((item) => item.category && item.amount !== undefined);
  const rows = sourceReports.map((item, index) => ({
    ...item,
    id: item.id ?? index,
    category: item.category || item.name || "—",
    recordType: item.recordType || "Reported fact",
    reportedDisplay: formatCurrency(item.value, currency),
    allocatedDisplay: formatCurrency(item.allocated ?? item.amount, currency),
    spentDisplay: formatCurrency(item.spent ?? item.expenditure, currency),
    remainingDisplay: formatCurrency(item.remaining, currency),
    source: item.source || "Not reported",
    evidence: Array.isArray(item.evidence) && item.evidence.length
      ? item.evidence.join(" — ")
      : "Not reported",
  }));

  return (
    <OperationalResourcePage
      title="Budget overview"
      description="Review confirmed budget figures and category allocations reported by the backend."
      loading={loading}
      error={error}
      onRefresh={() => loadResource("budget")}
      stats={[
        { title: "Total available budget", value: formatCurrency(totals.total, currency), icon: Banknote },
        { title: "Allocated budget", value: formatCurrency(totals.allocated, currency), icon: Wallet },
        { title: "Reported requirement", value: formatCurrency(summary.reportedRequirement, summary.requirementUnit || currency), icon: CircleDollarSign },
        { title: "Remaining budget", value: formatCurrency(totals.remaining, currency), icon: CircleDollarSign },
        { title: "Budget utilization", value: totals.utilization === undefined ? undefined : `${totals.utilization}%`, icon: ChartNoAxesCombined },
      ]}
      columns={[
        { key: "category", label: "Category" },
        { key: "recordType", label: "Record" },
        { key: "reportedDisplay", label: "Reported amount" },
        { key: "allocatedDisplay", label: `Allocated${currency ? ` (${currency})` : ""}` },
        { key: "spentDisplay", label: "Recorded expenditure" },
        { key: "remainingDisplay", label: "Remaining" },
        { key: "source", label: "Source" },
        { key: "evidence", label: "Evidence" },
      ]}
      rows={rows}
      emptyMessage="No verified budget or expenditure records are available."
    >
      <BudgetChart data={chartData} currency={currency} />
    </OperationalResourcePage>
  );
}

export default Budget;
