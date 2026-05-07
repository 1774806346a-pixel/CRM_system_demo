import type { SqlReviewRecord } from "./api";
import { toChineseText } from "../../lib/display-text";

export function SqlEvidencePanel(props: { item: SqlReviewRecord | null }) {
  if (!props.item) {
    return <aside className="ops-card ops-panel ops-detail-panel">请选择一条销售合格线索审核记录。</aside>;
  }

  return (
    <aside className="ops-card ops-panel ops-detail-panel">
      <h4>资格证据</h4>
      <ul className="ops-list">
        <li>需求场景：{props.item.needScenario}</li>
        <li>关键角色：{toChineseText(props.item.keyRoles)}</li>
        <li>时间窗口：{props.item.timeWindow}</li>
        <li>主要约束：{props.item.constraints}</li>
        <li>最近互动：{props.item.latestInteractionSummary}</li>
      </ul>
    </aside>
  );
}
