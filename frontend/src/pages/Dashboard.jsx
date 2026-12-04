import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  FileText,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import OperationalStatus from "../components/dashboard/OperationalStatus";
import PriorityAlerts from "../components/dashboard/PriorityAlerts";
import RecentActivity from "../components/dashboard/RecentActivity";
import StatCard from "../components/dashboard/StatCard";
import ResourceChart from "../components/charts/ResourceChart";
import Loader from "../components/common/Loader";
import useMessages from "../hooks/useMessages";
import useTrace from "../hooks/useTrace";
import useReliefPlan from "../hooks/useReliefPlan";
import PageHeader from "../components/layout/PageHeader";
import formatDate from "../utils/formatDate";

const resourceKeys = ["shelter", "food", "transport", "medical", "volunteers"];

function isNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function Dashboard() {
  const navigate = useNavigate();
  const {
    messages,
    messagesLoaded,
    loading: messagesLoading,
    error: messagesError,
    loadMessages,
  } = useMessages();
  const {
    conflicts,
    traces,
    tokenStats,
    dataLoaded: traceLoaded,
    loading: traceLoading,
    error: traceError,
    loadConflicts,
    loadTraces,
    loadTokens,
  } = useTrace();
  const {
    reliefData,
    dataLoaded: reliefLoaded,
    loading: reliefLoading,
    error: reliefError,
    loadPlan,
    loadResource,
  } = useReliefPlan();
  const initialLoadStarted = useRef(false);

  const refreshDashboard = useCallback(
    (force = false) => {
      const requests = [];
      if (force || !messagesLoaded) requests.push(loadMessages(force));
      if (force || !traceLoaded.conflicts) requests.push(loadConflicts());
      if (force || !traceLoaded.traces) requests.push(loadTraces());
      if (force || !traceLoaded.tokenStats) requests.push(loadTokens());
      if (force || !reliefLoaded.plan) requests.push(loadPlan());
      for (const resource of resourceKeys) {
        if (force || !reliefLoaded.resources[resource]) {
          requests.push(loadResource(resource));
        }
      }
      return Promise.all(requests);
    },
    [
      loadConflicts,
      loadMessages,
      loadPlan,
      loadResource,
      loadTokens,
      loadTraces,
      messagesLoaded,
      reliefLoaded,
      traceLoaded,
    ],
  );

  useEffect(() => {
    if (initialLoadStarted.current) return;
    initialLoadStarted.current = true;
    void refreshDashboard();
  }, [refreshDashboard]);

  const unresolvedConflicts = useMemo(
    () =>
      conflicts.filter(
        (conflict) => String(conflict.status).toLowerCase() === "unresolved",
      ),
    [conflicts],
  );
  const extractedFactCount = useMemo(() => {
    const factIds = new Set();
    messages.forEach((message, messageIndex) => {
      (Array.isArray(message.extractedFacts) ? message.extractedFacts : []).forEach(
        (fact, factIndex) => {
          factIds.add(fact.id || `${message.id || messageIndex}-fact-${factIndex}`);
        },
      );
    });
    return factIds.size;
  }, [messages]);
  const activities = useMemo(() => {
    const messageActivities = messages.map((message, index) => {
      const timestamp =
        message.receivedAt ||
        message.createdAt ||
        message.created_at ||
        message.date ||
        null;
      return {
        id: message.id ?? `message-${index}`,
        type: "message",
        title: message.source || "Incoming message",
        description: message.content || "Message received",
        time: timestamp ? formatDate(timestamp, { includeTime: true }) : "Timestamp unavailable",
        sortTime: timestamp ? Date.parse(timestamp) : 0,
      };
    });
    const traceActivities = traces.map((trace, index) => ({
      id: trace.id ?? `trace-${index}`,
      type: "system",
      title: trace.model || "Model execution",
      description: `${trace.area || "Processing"} · ${trace.status || "Status not reported"}`,
      time: trace.timestamp
        ? formatDate(trace.timestamp, { includeTime: true })
        : "Timestamp unavailable",
      sortTime: trace.timestamp ? Date.parse(trace.timestamp) : 0,
    }));

    return [...messageActivities, ...traceActivities]
      .sort((first, second) => second.sortTime - first.sortTime)
      .slice(0, 4);
  }, [messages, traces]);
  const alerts = useMemo(
    () =>
      unresolvedConflicts.map((conflict, index) => {
        const values = [conflict.firstReportedValue, conflict.conflictingValue]
          .filter((value) => value !== null && value !== undefined)
          .map(String)
          .join(" vs ");
        const title = [conflict.resourceName || conflict.category, conflict.location]
          .filter(Boolean)
          .join(" · ");
        return {
          id: conflict.id ?? index,
          title: title || "Information conflict",
          priority: "Unresolved",
          description:
            values ||
            conflict.resolutionExplanation ||
            "Conflicting source records need review.",
          source: conflict.firstSource || undefined,
        };
      }),
    [unresolvedConflicts],
  );
  const resourceChartData = useMemo(() => {
    const definitions = [
      {
        key: "shelter",
        resource: "Shelter",
        available: ["availableCapacity"],
        allocated: ["occupiedCapacity"],
      },
      {
        key: "food",
        resource: "Food",
        available: ["availableStock", "available"],
        allocated: ["allocatedSupplies", "allocated"],
      },
      {
        key: "transport",
        resource: "Transport",
        available: ["availableVehicles", "available"],
        allocated: ["assignedVehicles", "allocated"],
      },
      {
        key: "medical",
        resource: "Medical",
        available: ["availableSupplies", "available"],
        allocated: ["allocated"],
      },
      {
        key: "volunteers",
        resource: "Volunteers",
        available: ["availableVolunteers", "available"],
        allocated: ["assignedVolunteers", "allocated"],
      },
    ];

    return definitions
      .map((definition) => {
        const summary = reliefData[definition.key]?.summary;
        const available = definition.available
          .map((key) => summary?.[key])
          .find(isNumber);
        const allocated = definition.allocated
          .map((key) => summary?.[key])
          .find(isNumber);
        return { resource: definition.resource, available, allocated };
      })
      .filter((item) => isNumber(item.available) && isNumber(item.allocated));
  }, [reliefData]);

  const modelCalls =
    typeof tokenStats?.totalCalls === "number"
      ? tokenStats.totalCalls
      : traceLoaded.traces
        ? traces.length
        : undefined;
  const metrics = [
    {
      title: "Incoming messages",
      value: messagesLoaded ? messages.length.toLocaleString() : "—",
      description: messagesLoaded ? "Records returned by the backend" : "Waiting for backend data",
      icon: MessageSquareText,
      color: "brown",
    },
    {
      title: "Open conflicts",
      value: traceLoaded.conflicts
        ? unresolvedConflicts.length.toLocaleString()
        : "—",
      description: traceLoaded.conflicts ? "Awaiting review" : "Waiting for backend data",
      icon: AlertTriangle,
      color: "rose",
    },
    {
      title: "Model executions",
      value: isNumber(modelCalls) ? modelCalls.toLocaleString() : "—",
      description: traceLoaded.tokenStats || traceLoaded.traces
        ? "Backend-recorded model calls"
        : "Waiting for execution data",
      icon: Activity,
      color: "mauve",
    },
    {
      title: "Extracted facts",
      value: messagesLoaded ? extractedFactCount.toLocaleString() : "—",
      description: messagesLoaded ? "Unique facts linked to message sources" : "Waiting for message data",
      icon: FileText,
      color: "green",
    },
  ];
  const errors = [...new Set([messagesError, traceError, reliefError].filter(Boolean))];
  const loading = messagesLoading || traceLoading || reliefLoading;
  const plan = reliefData.plan;
  const planAvailable = Array.isArray(plan?.days) && plan.days.length > 0;
  const planStatus =
    plan?.status === "validated"
      ? "Validated plan"
      : plan?.status === "not_validated"
        ? "Plan needs review"
        : planAvailable
          ? `Plan status: ${plan.status || "Not reported"}`
          : "No generated plan";

  return (
    <div className="page-content">
      <PageHeader
        eyebrow="Flood relief intelligence"
        title="A clear view of the response."
        description="Monitor verified updates, planning activity, and outstanding decisions from one workspace."
        actionLabel="Refresh dashboard"
        onAction={() => refreshDashboard(true)}
        loading={loading}
      />
      {errors.length > 0 && (
        <p className="inline-error" role="alert">{errors.join(" ")}</p>
      )}
      {loading && <Loader message="Loading current backend information..." />}

      <div className="kpi-grid">
        {metrics.map((metric, index) => (
          <StatCard {...metric} index={index} key={metric.title} />
        ))}
      </div>

      <section className="surface-card">
        <div className="card-heading">
          <div>
            <h2 className="card-title">Quick access</h2>
            <p className="card-description">Continue with a response workflow</p>
          </div>
        </div>
        <div className="quick-actions">
          <Link className="quick-action" to="/messages">
            <span className="quick-action-icon"><MessageSquareText size={17} /></span>
            <span className="quick-action-label">Review incoming messages</span>
            <ArrowUpRight size={15} className="ml-auto" />
          </Link>
          <Link className="quick-action" to="/relief-plan">
            <span className="quick-action-icon"><CalendarDays size={17} /></span>
            <span className="quick-action-label">Open the relief plan</span>
            <ArrowUpRight size={15} className="ml-auto" />
          </Link>
          <Link className="quick-action" to="/execution-trace">
            <span className="quick-action-icon"><ShieldCheck size={17} /></span>
            <span className="quick-action-label">Inspect agent activity</span>
            <ArrowUpRight size={15} className="ml-auto" />
          </Link>
        </div>
      </section>

      <div className="dashboard-columns">
        <OperationalStatus
          status={planStatus}
          lastUpdated={
            plan?.generatedAt
              ? formatDate(plan.generatedAt, { includeTime: true })
              : undefined
          }
        />
        <PriorityAlerts
          alerts={alerts}
          onViewAll={() => navigate("/conflicts")}
        />
      </div>

      <div className="dashboard-lower">
        <RecentActivity activities={activities} />
        <ResourceChart data={resourceChartData} />
      </div>
    </div>
  );
}

export default Dashboard;
