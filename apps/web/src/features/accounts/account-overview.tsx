import type { Account360Record } from "./api";
import { toChineseText } from "../../lib/display-text";

export function AccountOverview(props: { data: Account360Record }) {
  const { data } = props;

  return (
    <section>
      <h3>{toChineseText(data.account.name)}</h3>
      <p>
        {toChineseText(data.account.industry)} / {toChineseText(data.account.region)} / 客户等级 {data.account.accountTier}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
        <article style={{ border: "1px solid #ccc", borderRadius: 10, padding: 12 }}>
          <strong>线索</strong>
          <p>{data.leads.length}</p>
        </article>
        <article style={{ border: "1px solid #ccc", borderRadius: 10, padding: 12 }}>
          <strong>销售合格线索</strong>
          <p>{data.sqlRecords.length}</p>
        </article>
        <article style={{ border: "1px solid #ccc", borderRadius: 10, padding: 12 }}>
          <strong>商机</strong>
          <p>{data.opportunities.length}</p>
        </article>
      </div>

      <h4>最近互动</h4>
      <ul>
        {data.recentInteractions.map((item) => (
          <li key={`${item.type}-${item.at}`}>{toChineseText(item.summary)}</li>
        ))}
      </ul>

      <h4>风险信号</h4>
      <ul>
        {data.riskSignals.map((item) => (
          <li key={item}>{toChineseText(item)}</li>
        ))}
      </ul>
    </section>
  );
}
