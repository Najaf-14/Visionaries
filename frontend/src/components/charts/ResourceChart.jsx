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
              <CartesianGrid strokeDasharray="3 3" stroke="#EAE2E2" />

              <XAxis
                dataKey="resource"
                tick={{ fill: "#756C70", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                tick={{ fill: "#756C70", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip />
              <Legend />

              <Bar
                dataKey="available"
                name="Available"
                fill="#9F95A6"
                radius={[5, 5, 0, 0]}
              />

              <Bar
                dataKey="allocated"
                name="Allocated"
                fill="#4A342F"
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
