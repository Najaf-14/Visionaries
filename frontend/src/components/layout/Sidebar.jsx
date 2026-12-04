import {
  Activity,
  CalendarDays,
  GitCompareArrows,
  HeartPulse,
  House,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ShieldCheck,
  Truck,
  Utensils,
  Users,
  Wallet,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { APP_NAME, APP_SUBTITLE, NAVIGATION_GROUPS, ROUTES } from "../../utils/constants";

const icons = {
  Activity,
  CalendarDays,
  GitCompareArrows,
  HeartPulse,
  House,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Truck,
  Utensils,
  Users,
  Wallet,
};

function NavigationLink({ item }) {
  const Icon = icons[item.icon];

  return (
    <NavLink
      to={item.path}
      end={item.path === "/"}
      className={({ isActive }) =>
        `sidebar-link${isActive ? " sidebar-link-active" : ""}`
      }
    >
      {Icon && <Icon size={17} strokeWidth={1.8} aria-hidden="true" />}
      <span>{item.label}</span>
    </NavLink>
  );
}

function Sidebar() {
  return (
    <aside className="desktop-sidebar">
      <NavLink className="brand-lockup" to="/" aria-label={`${APP_NAME} home`}>
        <span className="brand-mark"><ShieldCheck size={21} /></span>
        <span>
          <span className="brand-name">{APP_NAME}</span>
          <span className="brand-subtitle">{APP_SUBTITLE}</span>
        </span>
      </NavLink>

      <nav className="sidebar-navigation" aria-label="Main navigation">
        {NAVIGATION_GROUPS.map((group) => (
          <section className="nav-group" key={group.title}>
            <p className="nav-group-title">{group.title}</p>
            <div className="nav-group-links">
              {group.items.map((item) => (
                <NavigationLink item={item} key={item.path} />
              ))}
            </div>
          </section>
        ))}
      </nav>

      <div className="sidebar-footer">
        <NavigationLink item={{ label: "Settings", path: ROUTES.settings, icon: "Settings" }} />
        <div className="sidebar-note">
          <span className="status-dot" />
          <span>Workspace ready for verified data</span>
        </div>
        <p className="sidebar-copyright">Visionaries · Relief operations</p>
      </div>
    </aside>
  );
}

export default Sidebar;
