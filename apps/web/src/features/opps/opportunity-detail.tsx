import { formatOpportunityStage, type OpportunityRecord } from "./api";

export function OpportunityDetail(props: { opportunity: OpportunityRecord | null }) {
  if (!props.opportunity) {
    return <aside>请选择一个商机查看详情。</aside>;
  }

  return (
    <aside style={{ border: "1px solid #ccc", borderRadius: 12, padding: 16 }}>
      <h3>{props.opportunity.name}</h3>
      <p>负责人：{props.opportunity.ownerId}</p>
      <p>当前阶段：{formatOpportunityStage(props.opportunity.opportunityStage)}</p>
      <p>赢率：{props.opportunity.probability}%</p>

      <h4>阶段历史</h4>
      <ul>
        {props.opportunity.history.map((entry, index) => (
          <li key={`${entry.stage}-${index}`}>
            {formatOpportunityStage(entry.stage)} · {entry.reason} · {entry.ownerId}
          </li>
        ))}
      </ul>
    </aside>
  );
}
