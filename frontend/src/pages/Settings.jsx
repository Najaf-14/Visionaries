import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, FileUp, KeyRound, Server, Settings2, ShieldCheck } from "lucide-react";
import Badge from "../components/common/Badge";
import PageHeader from "../components/layout/PageHeader";
import { getApiErrorMessage, getApiHealth } from "../services/api";
import {
  getProcessingStatus,
  getTokenStatistics,
} from "../services/traceService";

function SettingRow({ label, value, badge }) {
  return (
    <div className="setting-row">
      <span className="setting-label">{label}</span>
      {badge ? <Badge variant={badge.variant}>{badge.label}</Badge> : <span className="setting-value">{value}</span>}
    </div>
  );
}

function Settings() {
  const [health, setHealth] = useState(null);
  const [processingStatus, setProcessingStatus] = useState(null);
  const [tokenStats, setTokenStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const hasApiUrl = Boolean(import.meta.env.VITE_API_URL);

  const fetchStatus = useCallback(
    () =>
      Promise.allSettled([
      getApiHealth(),
      getProcessingStatus(),
      getTokenStatistics(),
      ]),
    [],
  );

  const applyStatus = useCallback((results) => {
    const failures = [];

    if (results[0].status === "fulfilled") {
      setHealth(results[0].value);
    } else {
      setHealth(null);
      failures.push(getApiErrorMessage(results[0].reason));
    }
    if (results[1].status === "fulfilled") {
      setProcessingStatus(results[1].value);
    } else {
      setProcessingStatus(null);
      failures.push(getApiErrorMessage(results[1].reason));
    }
    if (results[2].status === "fulfilled") {
      setTokenStats(results[2].value);
    } else {
      setTokenStats(null);
      failures.push(getApiErrorMessage(results[2].reason));
    }

    setError([...new Set(failures)].join(" "));
    setLoading(false);
  }, []);

  const refreshStatus = useCallback(() => {
    setLoading(true);
    setError("");
    void fetchStatus().then((results) => {
      if (mounted.current) applyStatus(results);
    });
  }, [applyStatus, fetchStatus]);

  useEffect(() => {
    mounted.current = true;
    void fetchStatus().then((results) => {
      if (mounted.current) applyStatus(results);
    });
    return () => {
      mounted.current = false;
    };
  }, [applyStatus, fetchStatus]);

  const apiStatus =
    health?.status === "ok"
      ? { label: "Connected", variant: "success" }
      : loading
        ? { label: "Checking", variant: "warning" }
        : { label: "Unavailable", variant: "danger" };
  const processingLabel =
    processingStatus?.processing === true
      ? "Processing"
      : processingStatus?.processing === false
        ? "Idle"
        : "Unknown";
  const rateLimit = processingStatus?.rateLimit;
  const rateLimitLabel =
    typeof rateLimit?.remaining === "number" &&
    typeof rateLimit?.maxCallsPerMinute === "number"
      ? `${rateLimit.remaining} of ${rateLimit.maxCallsPerMinute} calls remaining`
      : "Not available";

  return (
    <div className="page-content">
      <PageHeader
        eyebrow="Workspace preferences"
        title="System settings"
        description="Review application and integration readiness. Sensitive credentials are never displayed in this client."
        actionLabel="Refresh status"
        onAction={refreshStatus}
        loading={loading}
      />
      {error && <p className="inline-error" role="alert">{error}</p>}

      <div className="content-columns">
        <section className="surface-card">
          <div className="card-heading">
            <div>
              <h2 className="card-title icon-label"><Settings2 size={16} /> Application</h2>
              <p className="card-description">Workspace information and operational defaults</p>
            </div>
          </div>
          <SettingRow label="Application" value="Visionaries — Flood Relief Intelligence" />
          <SettingRow label="Environment" value={import.meta.env.MODE || "Development"} />
          <SettingRow label="Processing mode" value={processingLabel} />
          <SettingRow label="Plan generation" value="Runs after successful explicit message processing" />
        </section>

        <section className="surface-card">
          <div className="card-heading">
            <div>
              <h2 className="card-title icon-label"><Server size={16} /> Integrations</h2>
              <p className="card-description">
                Status reflects responses from existing backend health and trace APIs.
              </p>
            </div>
          </div>
          <SettingRow label="API connection" badge={apiStatus} />
          <SettingRow
            label="Base URL configuration"
            value={hasApiUrl ? "VITE_API_URL is configured" : "Using local development default"}
          />
          <SettingRow label="AI model" value={tokenStats?.model || "Not recorded in traces"} />
          <SettingRow label="Gemini rate limit" value={rateLimitLabel} />
          <SettingRow label="Credentials" value="Backend-only; no credential values are exposed in this client" />
          <SettingRow
            label="Health response"
            value={health?.timestamp || "Not available"}
          />
        </section>
      </div>

      <section className="surface-card">
        <div className="card-heading">
          <div>
            <h2 className="card-title">Processing & uploads</h2>
            <p className="card-description">Capabilities supported by the current backend routes</p>
          </div>
        </div>
        <SettingRow label="Accepted upload formats" value="TXT, PDF, DOCX (10 MB backend limit)" />
        <SettingRow label="Message processing" value="Available; initiated explicitly from Incoming messages" />
        <SettingRow label="After processing" value="The backend extracts facts, resolves conflicts, and generates a plan" />
        <SettingRow label="After upload or submission" value="Messages are stored first; processing is not automatic" />
      </section>

      <section className="surface-card">
        <div className="card-heading">
          <div>
            <h2 className="card-title">System status</h2>
            <p className="card-description">Values come from backend health, trace, and processing-status responses</p>
          </div>
        </div>
        <div className="kpi-grid">
          <div className="data-notice"><Activity size={16} /><span>{health?.status === "ok" ? "Backend health verified" : loading ? "Checking backend health" : "Backend health unavailable"}</span></div>
          <div className="data-notice"><FileUp size={16} /><span>TXT, PDF, and DOCX uploads supported</span></div>
          <div className="data-notice"><KeyRound size={16} /><span>API credentials remain server-side</span></div>
          <div className="data-notice"><ShieldCheck size={16} /><span>Operational data is returned by the backend</span></div>
        </div>
      </section>

      <section className="surface-card">
        <h2 className="card-title">About Visionaries</h2>
        <p className="page-description">
          Visionaries is a flood relief planning workspace designed to organize incoming reports, preserve their sources, and support accountable response decisions.
        </p>
      </section>
    </div>
  );
}

export default Settings;
