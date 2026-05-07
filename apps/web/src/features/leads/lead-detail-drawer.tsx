import type { LeadRecord } from "./api";
import { toChineseText } from "../../lib/display-text";

interface LeadDetailDrawerProps {
  lead: LeadRecord | null;
  onRerunMatch: () => void;
  onRerunScore: () => void;
}

export function LeadDetailDrawer(props: LeadDetailDrawerProps) {
  if (!props.lead) {
    return (
      <aside className="ops-card ops-panel ops-detail-panel">
        <p>选择一条线索查看详情。</p>
      </aside>
    );
  }

  return (
    <aside className="ops-card ops-panel ops-detail-panel">
      <h3>{toChineseText(props.lead.companyName)}</h3>
      <p>联系人：{toChineseText(props.lead.contactName)}</p>
      <p>匹配账户：{props.lead.matchedAccount}</p>

      <h4>标准化字段</h4>
      <ul className="ops-meta-list">
        <li>邮箱：{props.lead.normalizedFields.email}</li>
        <li>电话：{props.lead.normalizedFields.phone}</li>
        <li>渠道：{toChineseText(props.lead.normalizedFields.sourceChannel)}</li>
      </ul>

      <h4>评分解释</h4>
      <ul className="ops-meta-list">
        {props.lead.scoreExplanation.map((item) => (
          <li key={item}>{toChineseText(item)}</li>
        ))}
      </ul>

      <div className="ops-action-row">
        <button type="button" onClick={props.onRerunMatch} className="ops-button">
          手动重跑匹配
        </button>
        <button type="button" onClick={props.onRerunScore} className="ops-button">
          手动重跑评分
        </button>
      </div>
    </aside>
  );
}
