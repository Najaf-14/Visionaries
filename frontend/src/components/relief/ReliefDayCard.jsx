import Badge from "../common/Badge";

function ReliefDayCard({ day, date, activities = [], status = "Pending" }) {
  const statusVariant =
    status === "Completed" ? "success" : status === "Pending" ? "default" : "warning";

  return (
    <article className="surface-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="card-title">{day || "Relief day"}</h3>
          {date && <p className="mt-1 text-sm text-[#756C70]">{date}</p>}
        </div>
        <Badge variant={statusVariant}>{status}</Badge>
      </div>

      <div className="mt-5 space-y-4">
        {activities.length === 0 ? (
          <p className="text-sm text-[#756C70]">
            No activities are recorded for this day.
          </p>
        ) : (
          activities.map((activity, index) => {
            const item =
              typeof activity === "string" ? { title: activity } : activity;
            return (
              <div key={item.id ?? index} className="flex gap-3">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#9F95A6]" />
                <div>
                  <p className="text-sm font-medium text-[#0B0808]">
                    {item.title || item.activity || "Activity"}
                  </p>
                  {item.description && (
                    <p className="mt-1 text-xs text-[#756C70]">{item.description}</p>
                  )}
                  {item.time && (
                    <p className="mt-1 text-xs font-medium text-[#62565F]">{item.time}</p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </article>
  );
}

export default ReliefDayCard;
