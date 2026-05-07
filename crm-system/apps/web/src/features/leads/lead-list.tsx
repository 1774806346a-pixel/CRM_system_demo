import type { LeadRecord } from "./api";
import { LeadStatusBadge } from "./lead-status-badge";
import { toChineseText } from "../../lib/display-text";

interface LeadListProps {
  leads: LeadRecord[];
  selectedLeadId: string | null;
  onSelect: (leadId: string) => void;
  statusFilter: "all" | "pending" | "processed" | "review";
  onStatusFilterChange: (next: "all" | "pending" | "processed" | "review") => void;
  sortKey: "score" | "name";
  onSortKeyChange: (next: "score" | "name") => void;
}

export function LeadList(props: LeadListProps) {
  return (
    <section className="ops-card ops-panel">
      <div className="ops-filter-row">
        <label>
          状态：
          <select
            value={props.statusFilter}
            onChange={(event) => props.onStatusFilterChange(event.target.value as LeadListProps["statusFilter"])}
          >
            <option value="all">全部</option>
            <option value="pending">待处理</option>
            <option value="processed">已处理</option>
            <option value="review">待复核</option>
          </select>
        </label>

        <label>
          排序：
          <select
            value={props.sortKey}
            onChange={(event) => props.onSortKeyChange(event.target.value as LeadListProps["sortKey"])}
          >
            <option value="score">按评分</option>
            <option value="name">按公司名</option>
          </select>
        </label>
      </div>

      <ul className="ops-list">
        {props.leads.map((lead) => (
          <li key={lead.id}>
            <button
              type="button"
              onClick={() => props.onSelect(lead.id)}
              className={props.selectedLeadId === lead.id ? "ops-record-card is-selected" : "ops-record-card"}
            >
              <div className="ops-filter-row">
                <strong>{toChineseText(lead.companyName)}</strong>
                <LeadStatusBadge state={lead.reviewState} />
              </div>
              <div>{toChineseText(lead.contactName)}</div>
              <div>评分：{lead.score}</div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
