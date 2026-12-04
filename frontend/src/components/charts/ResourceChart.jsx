import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const tooltipStyle = {
  backgroundColor: "rgba(29, 22, 25, 0.96)",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: "12px",
  color: "#F5F1F1",
};

function ResourceChart({ data = [] }) {
  const validData = data.filter(
    (item) =>
      item.resource &&
      typeof item.available === "number" &&
      Number.isFinite(item.available) &&
      typeof item.allocated === "number" &&
      Number.isFinite(item.allocated),
  );

  return (
    <section className="surface-card">
      <div className="card-heading">
        <div>
          <h2 className="card-title">Resource overview</h2>
          <p className="card-description">
            Verified available and allocated quantities
          </p>
        </div>
      </div>

      {validData.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#756C70]">
          No resource data available.
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={validData}
              margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.10)" />

              <XAxis
                dataKey="resource"
                tick={{ fill: "#B0A6AA", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                tick={{ fill: "#B0A6AA", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "#F5F1F1" }} itemStyle={{ color: "#D6CBD0" }} />
              <Legend wrapperStyle={{ color: "#D6CBD0", fontSize: 11 }} />

              <Bar
                dataKey="available"
                name="Available"
                fill="#9F95A6"
                radius={[5, 5, 0, 0]}
              />

              <Bar
                dataKey="allocated"
                name="Allocated"
                fill="#C4B0B4"
                radius={[5, 5, 0, 0]}
                isAnimationActive
                animationDuration={450}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default ResourceChart;
