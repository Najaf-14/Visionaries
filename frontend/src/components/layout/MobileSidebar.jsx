import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
  X,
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

function MobileSidebar({ isOpen, onClose }) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("dialog-open");
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("dialog-open");
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="mobile-sidebar-layer">
          <motion.button
            type="button"
            className="mobile-sidebar-backdrop"
            aria-label="Close navigation"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
          />
          <motion.aside
            className="mobile-sidebar"
            aria-label="Mobile navigation"
            initial={reduceMotion ? false : { x: "-100%" }}
            animate={{ x: 0 }}
            exit={reduceMotion ? undefined : { x: "-100%" }}
            transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
          >
            <div className="mobile-sidebar-heading">
              <NavLink className="brand-lockup" to="/" onClick={onClose}>
                <span className="brand-mark"><ShieldCheck size={21} /></span>
                <span>
                  <span className="brand-name">{APP_NAME}</span>
                  <span className="brand-subtitle">{APP_SUBTITLE}</span>
                </span>
              </NavLink>
              <button className="icon-button mobile-close" onClick={onClose} aria-label="Close menu">
                <X size={20} />
              </button>
            </div>
            <nav className="sidebar-navigation" aria-label="Mobile main navigation">
              {NAVIGATION_GROUPS.map((group) => (
                <section className="nav-group" key={group.title}>
                  <p className="nav-group-title">{group.title}</p>
                  <div className="nav-group-links">
                    {group.items.map((item) => {
                      const Icon = icons[item.icon];
                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          end={item.path === "/"}
                          onClick={onClose}
                          className={({ isActive }) =>
                            `sidebar-link${isActive ? " sidebar-link-active" : ""}`
                          }
                        >
                          {Icon && <Icon size={17} strokeWidth={1.8} />}
                          <span>{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </section>
              ))}
              <NavLink
                to={ROUTES.settings}
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-link${isActive ? " sidebar-link-active" : ""}`
                }
              >
                <Settings size={17} />
                <span>Settings</span>
              </NavLink>
            </nav>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export default MobileSidebar;
