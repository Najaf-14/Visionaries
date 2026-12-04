import { Cpu, Hash, Activity, Clock } from "lucide-react";

function TokenSummary({
  totalCalls,
  totalTokens,
  inputTokens,
  outputTokens,
  model,
}) {
  const stats = [
    {
      label: "Model Calls",
      value: totalCalls,
      icon: Cpu,
    },
    {
      label: "Total Tokens",
      value: totalTokens,
      icon: Hash,
    },
    {
      label: "Input Tokens",
      value: inputTokens,
      icon: Activity,
    },
    {
      label: "Output Tokens",
      value: outputTokens,
      icon: Clock,
    },
  ];

  return (
    <div className="page-content">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article key={stat.label} className="stat-card">
              <div className="stat-topline">
                <p className="stat-label">{stat.label}</p>
                <Icon size={18} className="text-[#9F95A6]" />
              </div>
              <p className="stat-value">{stat.value === undefined || stat.value === null ? "—" : Number(stat.value).toLocaleString()}</p>
            </article>
          );
        })}
      </div>

      <div className="surface-card flex items-center justify-between gap-4">
        <div>
          <p className="stat-label">AI model</p>
          <p className="mt-1 text-sm font-semibold text-[#4A342F]">{model || "Not recorded"}</p>
        </div>
        <Badge variant={model ? "info" : "default"}>{model ? "From trace data" : "No model data"}</Badge>
      </div>
    </div>
  );
}

import Badge from "../common/Badge";

export default TokenSummary;
