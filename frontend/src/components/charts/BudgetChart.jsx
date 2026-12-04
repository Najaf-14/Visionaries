import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import formatCurrency from "../../utils/formatCurrency";

const tooltipStyle = {
  backgroundColor: "rgba(29, 22, 25, 0.96)",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: "12px",
  color: "#F5F1F1",
};

function BudgetChart({ data = [], currency }) {
  const validData = data.filter(
    (item) =>
      currency &&
      item.category &&
      typeof item.amount === "number" &&
      Number.isFinite(item.amount),
  );

  return (
    <section className="surface-card">
      <div className="card-heading">
        <div>
          <h2 className="card-title">Budget distribution</h2>
          <p className="card-description">Verified allocations by category</p>
        </div>
      </div>

      {validData.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#756C70]">
          {currency
            ? "No budget allocation data available."
            : "No allocations with a reported currency are available."}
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
                dataKey="category"
                tick={{ fill: "#B0A6AA", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                tick={{ fill: "#B0A6AA", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={{ color: "#F5F1F1" }}
                itemStyle={{ color: "#D6CBD0" }}
                formatter={(value) => [formatCurrency(value, currency), "Amount"]}
              />

              <Bar
                dataKey="amount"
                fill="#C4B0B4"
                radius={[6, 6, 0, 0]}
                barSize={38}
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

export default BudgetChart;
