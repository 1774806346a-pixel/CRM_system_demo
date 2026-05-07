import type { AccountConversionResponse } from "./api";
import { toChineseText } from "../../lib/display-text";

interface AccountConversionTableProps {
  data: AccountConversionResponse;
}

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(amount);
}

export function AccountConversionTable(props: AccountConversionTableProps) {
  return (
    <section style={{ border: "1px solid #d7dde8", borderRadius: 16, padding: 16, background: "#fff" }}>
      <div>
        <h3 style={{ margin: 0 }}>账户层转化率</h3>
        <p style={{ margin: "8px 0 0", color: "#4b5b74" }}>帮助识别具体账户的漏斗断点与高质量来源。</p>
      </div>

      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {props.data.rows.map((row) => (
          <article
            key={row.accountId}
            style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 12, background: "#fbfdff" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <strong>{`账户：${toChineseText(row.accountName)}`}</strong>
              <span>{`${toChineseText(row.industry)} · ${row.sourceLabel}`}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8, marginTop: 10 }}>
              <span>{`线索→市场合格线索 ${formatPercent(row.leadToMqlRate)}`}</span>
              <span>{`市场合格线索→销售合格线索 ${formatPercent(row.mqlToSqlRate)}`}</span>
              <span>{`销售合格线索→商机 ${formatPercent(row.sqlToOpportunityRate)}`}</span>
              <span>{`商机→赢单 ${formatPercent(row.opportunityToWinRate)}`}</span>
              <span>{`管道金额 ${formatCurrency(row.pipelineAmount)}`}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
