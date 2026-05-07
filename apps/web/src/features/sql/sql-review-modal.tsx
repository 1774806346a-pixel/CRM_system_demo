import { useState } from "react";
import type { SqlReviewRecord } from "./api";

export function SqlReviewModal(props: {
  item: SqlReviewRecord | null;
  onApprove: () => void;
  onReject: (reason: string) => Promise<void> | void;
  onCreateOpportunity: () => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!props.item) {
    return null;
  }

  async function handleReject() {
    if (!reason.trim()) {
      setError("退回必须填写原因");
      return;
    }

    setError("");
    await props.onReject(reason);
  }

  return (
    <section className="ops-card ops-panel ops-detail-panel">
      <h4>经理审核动作</h4>
      <div className="ops-action-row">
        <button type="button" className="ops-button" onClick={props.onApprove}>
          通过审核
        </button>
      </div>
      <div className="ops-action-row">
        <input
          className="ops-input"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="退回原因"
        />
        <button type="button" className="ops-button-secondary" onClick={handleReject}>
          退回
        </button>
        {error ? <p>{error}</p> : null}
      </div>
      <div className="ops-action-row">
        <button
          type="button"
          className="ops-button"
          disabled={!props.item.opportunityCreationAllowed}
          onClick={props.onCreateOpportunity}
        >
          一键创建商机
        </button>
      </div>
    </section>
  );
}
