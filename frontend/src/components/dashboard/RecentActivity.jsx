import {
  MessageSquare,
  CalendarCheck,
  AlertTriangle,
  Activity,
  Clock,
} from "lucide-react";

function RecentActivity({ activities = [] }) {
  const icons = {
    message: MessageSquare,
    plan: CalendarCheck,
    conflict: AlertTriangle,
    system: Activity,
  };

  const colors = {
      message: "tone-brown",
      plan: "tone-green",
      conflict: "tone-rose",
      system: "tone-mauve",
  };

  return (
    <section className="surface-card">
      <div className="card-heading">
        <div>
          <h2 className="card-title">Recent activity</h2>
          <p className="card-description">Latest recorded workspace events</p>
        </div>
      </div>

      {activities.length === 0 ? (
        <EmptyState
          title="No activity recorded"
          description="Verified updates will appear here after the backend begins processing messages."
          icon={Clock}
        />
      ) : (
        <div className="space-y-5">
          {activities.map((activity) => {
            const Icon = icons[activity.type] || Activity;

            return (
              <div key={activity.id} className="flex items-start gap-3">
                <div
                  className={`stat-icon shrink-0 ${
                    colors[activity.type] || colors.system
                  }`}
                >
                  <Icon size={18} />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-[#0B0808]">
                    {activity.title}
                  </h3>

                  <p className="text-xs text-[#756C70] mt-1">
                    {activity.description}
                  </p>

                  <p className="text-[11px] text-[#9F95A6] mt-2">
                    {activity.time}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

import EmptyState from "../common/EmptyState";

export default RecentActivity;
