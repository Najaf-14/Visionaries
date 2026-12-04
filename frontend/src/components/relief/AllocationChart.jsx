import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

const COLORS = ["#C4B0B4", "#9F95A6", "#A97B84", "#7F6D7B", "#D5C7CA"];
const tooltipStyle = {
  backgroundColor: "rgba(29, 22, 25, 0.96)",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: "12px",
  color: "#F5F1F1",
};

function AllocationChart({ data = [], title = "Resource allocation" }) {
  const validData = data.filter((item) => Number(item.value) > 0 && item.name);

  return (
    <section className="surface-card">
      <h2 className="card-title">{title}</h2>
      {validData.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#756C70]">
          No allocation data available.
        </div>
      ) : (
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={validData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="45%"
                outerRadius={90}
                paddingAngle={3}
                isAnimationActive
                animationDuration={450}
                label={{ fill: "#F5F1F1", fontSize: 11 }}
              >
                {validData.map((item, index) => (
                  <Cell
                    key={`${item.name}-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend verticalAlign="bottom" wrapperStyle={{ color: "#D6CBD0", fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default AllocationChart;
