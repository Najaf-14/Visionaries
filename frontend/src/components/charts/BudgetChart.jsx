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
              <CartesianGrid strokeDasharray="3 3" stroke="#EAE2E2" />

              <XAxis
                dataKey="category"
                tick={{ fill: "#756C70", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                tick={{ fill: "#756C70", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                formatter={(value) => [formatCurrency(value, currency), "Amount"]}
              />

              <Bar
                dataKey="amount"
                fill="#4A342F"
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
