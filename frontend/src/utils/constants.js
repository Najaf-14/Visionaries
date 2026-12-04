export const APP_NAME = "Visionaries";
export const APP_SUBTITLE = "Flood Relief Intelligence";

export const NAVIGATION_GROUPS = [
  {
    title: "Workspace",
    items: [
      { label: "Overview", path: "/", icon: "LayoutDashboard" },
      { label: "Messages", path: "/messages", icon: "MessageSquare" },
      { label: "Relief plan", path: "/relief-plan", icon: "CalendarDays" },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Shelter", path: "/shelter", icon: "House" },
      { label: "Food & supplies", path: "/food", icon: "Utensils" },
      { label: "Transport", path: "/transport", icon: "Truck" },
      { label: "Medical", path: "/medical", icon: "HeartPulse" },
      { label: "Budget", path: "/budget", icon: "Wallet" },
      { label: "Volunteer shifts", path: "/volunteers", icon: "Users" },
    ],
  },
  {
    title: "Oversight",
    items: [
      { label: "Execution trace", path: "/execution-trace", icon: "Activity" },
      { label: "Conflicts", path: "/conflicts", icon: "GitCompareArrows" },
    ],
  },
];

export const ROUTES = {
  dashboard: "/",
  messages: "/messages",
  reliefPlan: "/relief-plan",
  shelter: "/shelter",
  food: "/food",
  transport: "/transport",
  medical: "/medical",
  budget: "/budget",
  volunteers: "/volunteers",
  executionTrace: "/execution-trace",
  conflicts: "/conflicts",
  settings: "/settings",
};

export const RESOURCE_CATEGORIES = [
  "Shelter",
  "Food",
  "Medical",
  "Transport",
  "Volunteers",
];

export const MESSAGE_STATUSES = {
  received: "Received",
  processing: "Processing",
  processed: "Processed",
  failed: "Failed",
};

export const CONFLICT_STATUSES = {
  unresolved: "Unresolved",
  resolved: "Resolved",
  rejected: "Rejected",
};

export const VOLUNTEER_SHIFT_TYPES = ["Morning", "Afternoon", "Night"];

export const OPERATIONAL_PRIORITIES = ["Critical", "High", "Medium", "Low"];
