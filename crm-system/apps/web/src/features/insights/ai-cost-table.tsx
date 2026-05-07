import type { AiCostMetricsResponse } from "./api";

interface AiCostTableProps {
  data: AiCostMetricsResponse;
}

const statusColors = {
  good: { background: "#e8f8ee", text: "#156b39" },
  warning: { background: "#fff4db", text: "#8b5e00" },
  danger: { background: "#ffe7e7", text: "#9b1c1c" }
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(amount);
}

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function AiCostTable(props: AiCostTableProps) {
  return (
    <section style={{ border: "1px solid #d7dde8", borderRadius: 16, padding: 16, background: "#fff" }}>
      <div>
        <h3 style={{ margin: 0 }}>智能成本治理</h3>
        <p style={{ margin: "8px 0 0", color: "#4b5b74" }}>默认阈值状态按绿/黄/红展示，方便识别超支风险。</p>
      </div>

      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {props.data.rows.map((row) => (
          <article
            key={row.scope}
            style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 12, background: "#fbfdff" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <strong>{row.scopeLabel}</strong>
              <span
                style={{
                  borderRadius: 999,
                  padding: "4px 8px",
                  background: statusColors[row.status].background,
                  color: statusColors[row.status].text
                }}
              >
                {row.statusLabel}
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8, marginTop: 10 }}>
              <span>{`成本 ${formatCurrency(row.costUsd)}`}</span>
              <span>{`预算 ${formatCurrency(row.budgetUsd)}`}</span>
              <span>{`阈值使用率 ${formatPercent(row.usageRate)}`}</span>
              <span>{row.unitCostLabel}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
