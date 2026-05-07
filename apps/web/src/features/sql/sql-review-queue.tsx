import type { SqlReviewRecord } from "./api";
import { toChineseText } from "../../lib/display-text";

function sqlStatusLabel(status: SqlReviewRecord["sqlReviewStatus"]) {
  switch (status) {
    case "PENDING_REVIEW":
      return "待审核";
    case "APPROVED":
      return "已通过";
    case "REJECTED":
      return "已退回";
  }
}

function slaStatusLabel(status: SqlReviewRecord["slaStatus"]) {
  return status === "OVERDUE" ? "已超时" : "时限内";
}

export function SqlReviewQueue(props: {
  items: SqlReviewRecord[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const now = Date.now();

  return (
    <section className="ops-card ops-panel">
      <h3>销售合格线索审核队列</h3>
      <ul className="ops-list">
        {props.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => props.onSelect(item.id)}
              className={props.selectedId === item.id ? "ops-record-card is-selected" : "ops-record-card"}
            >
              <strong>{toChineseText(item.accountName)}</strong>
              <div>审核状态：{sqlStatusLabel(item.sqlReviewStatus)}</div>
              <div>服务时限：{slaStatusLabel(item.slaStatus)}</div>
              <div>
                倒计时：
                {item.slaStatus === "OVERDUE"
                  ? " 已超时"
                  : `${Math.max(0, Math.floor((new Date(item.slaDeadlineAt).getTime() - now) / (60 * 60 * 1000)))} 小时`}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
