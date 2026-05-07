import type { SourceEfficiencyResponse } from "./api";
import { toChineseText } from "../../lib/display-text";

interface SourceEfficiencyTableProps {
  data: SourceEfficiencyResponse;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(amount);
}

export function SourceEfficiencyTable(props: SourceEfficiencyTableProps) {
  return (
    <section style={{ border: "1px solid #d7dde8", borderRadius: 16, padding: 16, background: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
        <div>
          <h3 style={{ margin: 0 }}>来源效率</h3>
          <p style={{ margin: "8px 0 0", color: "#4b5b74" }}>关注来源贡献、销售合格线索产出与单位成本。</p>
        </div>
        <strong>{`${props.data.rows.length} / ${props.data.totalSources} 来源`}</strong>
      </div>

      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {props.data.rows.map((row) => (
          <article
            key={`${row.sourceChannel}-${row.industry}`}
            style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 12, background: "#fbfdff" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <strong>{row.sourceLabel}</strong>
              <span>{toChineseText(row.industry)}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8, marginTop: 10 }}>
              <span>{`销售合格线索 ${row.sqlCount}`}</span>
              <span>{`商机 ${row.opportunityCount}`}</span>
              <span>{`赢单 ${row.winCount}`}</span>
              <span>{`管道金额 ${formatCurrency(row.pipelineAmount)}`}</span>
              <span>{`每条销售合格线索 ${formatCurrency(row.costPerSql)}`}</span>
              <span>{`投资回报 ${row.roiMultiple.toFixed(1)} 倍`}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
