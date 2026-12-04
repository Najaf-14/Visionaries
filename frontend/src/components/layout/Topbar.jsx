import { useEffect, useState } from "react";
import { Menu, PanelTop, ShieldCheck } from "lucide-react";
import { useLocation } from "react-router-dom";
import { ROUTES } from "../../utils/constants";
import { getApiErrorMessage, getApiHealth } from "../../services/api";

const pageTitles = {
  [ROUTES.dashboard]: "Operations overview",
  [ROUTES.messages]: "Incoming messages",
  [ROUTES.reliefPlan]: "Relief plan",
  [ROUTES.shelter]: "Shelter management",
  [ROUTES.food]: "Food & supplies",
  [ROUTES.transport]: "Transport",
  [ROUTES.medical]: "Medical response",
  [ROUTES.budget]: "Budget",
  [ROUTES.volunteers]: "Volunteer shifts",
  [ROUTES.executionTrace]: "Execution trace",
  [ROUTES.conflicts]: "Conflict review",
  [ROUTES.settings]: "Settings",
};

function Topbar({ onMenuClick }) {
  const location = useLocation();
  const title = pageTitles[location.pathname] || "Operations";
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState("");
  const [checkingHealth, setCheckingHealth] = useState(true);

  useEffect(() => {
    let active = true;
    getApiHealth()
      .then((result) => {
        if (active) setHealth(result);
      })
      .catch((error) => {
        if (active) setHealthError(getApiErrorMessage(error));
      })
      .finally(() => {
        if (active) setCheckingHealth(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const connectionStatus =
    health?.status === "ok"
      ? "Backend connected"
      : checkingHealth
        ? "Checking backend"
        : "Backend unavailable";

  return (
    <header className="topbar">
      <div className="topbar-title-wrap">
        <button
          type="button"
          className="icon-button menu-button"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>
        <div>
          <p className="topbar-eyebrow"><PanelTop size={13} /> Response workspace</p>
          <h1 className="topbar-title">{title}</h1>
        </div>
      </div>
      <div className="topbar-status" title={healthError || connectionStatus} role="status">
        <span className="topbar-status-icon"><ShieldCheck size={16} /></span>
        <span>{connectionStatus}</span>
      </div>
    </header>
  );
}

export default Topbar;
