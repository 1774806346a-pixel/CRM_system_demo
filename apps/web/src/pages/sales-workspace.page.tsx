import { useMemo, useState } from "react";
import {
  createOpportunityFromSql,
  listSqlReviews,
  reviewSql,
  submitSqlReview,
  type SqlReviewRecord
} from "../features/sql/api";
import { SqlEvidencePanel } from "../features/sql/sql-evidence-panel";
import { SqlReviewModal } from "../features/sql/sql-review-modal";
import { SqlReviewQueue } from "../features/sql/sql-review-queue";
import { NurtureSequencePanel, type NurtureStepView } from "../features/workspace/nurture-sequence-panel";
import { OutreachComposer } from "../features/workspace/outreach-composer";
import { WorkQueue, type WorkQueueItem } from "../features/workspace/work-queue";
import { useEffect } from "react";

const queueItems: WorkQueueItem[] = [
  { id: "queue-1", title: "艾科首触达", type: "待触达" },
  { id: "queue-2", title: "贝塔跟进提醒", type: "待跟进" },
  { id: "queue-3", title: "伽马补充审核证据", type: "待补证据销售合格线索" }
];

const defaultSteps: NurtureStepView[] = [
  { id: "step-1", title: "首触达", dueAt: "2026-05-06 10:00", status: "pending" },
  { id: "step-2", title: "提醒", dueAt: "2026-05-07 10:00", status: "pending" },
  { id: "step-3", title: "回访", dueAt: "2026-05-09 10:00", status: "pending" }
];

const aiDraft = "您好，基于贵司近期的数据集成计划，我想分享一个相关客户案例，供您评估下一步合作。";

function sendStateLabel(state: "idle" | "pending-review" | "sent") {
  switch (state) {
    case "idle":
      return "待执行";
    case "pending-review":
      return "待审核发送";
    case "sent":
      return "已发送";
  }
}

export function SalesWorkspacePage() {
  const [selectedQueueId, setSelectedQueueId] = useState(queueItems[0].id);
  const [currentContent, setCurrentContent] = useState(aiDraft);
  const [sendMode, setSendMode] = useState<"pending-review" | "send-now">("pending-review");
  const [paused, setPaused] = useState(false);
  const [steps, setSteps] = useState(defaultSteps);
  const [sendState, setSendState] = useState<"idle" | "pending-review" | "sent">("idle");
  const [sqlQueue, setSqlQueue] = useState<SqlReviewRecord[]>([]);
  const [selectedSqlId, setSelectedSqlId] = useState<string | null>(null);
  const [lastCreatedOpportunityId, setLastCreatedOpportunityId] = useState<string | null>(null);

  useEffect(() => {
    listSqlReviews().then((items) => {
      setSqlQueue(items);
      setSelectedSqlId(items[0]?.id ?? null);
    });
  }, []);

  const selectedQueue = useMemo(
    () => queueItems.find((item) => item.id === selectedQueueId) ?? queueItems[0],
    [selectedQueueId]
  );
  const selectedSql = useMemo(() => sqlQueue.find((item) => item.id === selectedSqlId) ?? null, [sqlQueue, selectedSqlId]);
  const salesRecoveryQueueLabel = selectedSql?.sqlReviewStatus === "REJECTED" ? "伽马补充审核证据" : selectedQueue.title;

  function handlePauseToggle() {
    setPaused((current) => {
      const next = !current;
      setSteps((currentSteps) =>
        currentSteps.map((step) => ({
          ...step,
          status: step.status === "sent" ? "sent" : next ? "paused" : "pending"
        }))
      );
      return next;
    });
  }

  function handleReschedule(stepId: string) {
    setSteps((currentSteps) =>
      currentSteps.map((step) => (step.id === stepId ? { ...step, dueAt: `${step.dueAt} (改期)` } : step))
    );
  }

  function handleSend() {
    setSendState(sendMode === "pending-review" ? "pending-review" : "sent");
  }

  async function handleApproveSql() {
    if (!selectedSql) return;
    const next = await reviewSql(selectedSql.id, "APPROVED");
    setSqlQueue((current) => current.map((item) => (item.id === next.id ? next : item)));
  }

  async function handleRejectSql(reason: string) {
    if (!selectedSql) return;
    const next = await reviewSql(selectedSql.id, "REJECTED", reason);
    setSqlQueue((current) => current.map((item) => (item.id === next.id ? next : item)));
    setSelectedQueueId("queue-3");
  }

  async function handleCreateOpportunity() {
    if (!selectedSql) return;
    const created = await createOpportunityFromSql(selectedSql.id);
    setLastCreatedOpportunityId(created.id);
  }

  async function handleSubmitSql() {
    const next = await submitSqlReview();
    setSqlQueue((current) => [next, ...current]);
    setSelectedSqlId(next.id);
  }

  return (
    <section className="ops-page">
      <div className="ops-page-hero ops-card">
        <div>
          <p className="ops-eyebrow">销售现场运营</p>
          <h2>销售工作台</h2>
          <p>当前队列：{selectedQueue.title}</p>
        </div>
        <button type="button" onClick={handleSubmitSql} className="ops-button-secondary">
          提交销售合格线索
        </button>
      </div>
      <div className="ops-two-column">
        <WorkQueue items={queueItems} selectedId={selectedQueueId} onSelect={setSelectedQueueId} />
        <OutreachComposer
          draft={aiDraft}
          currentContent={currentContent}
          sendMode={sendMode}
          onChange={setCurrentContent}
          onModeChange={setSendMode}
        />
      </div>
      <div className="ops-signal-card">
        <NurtureSequencePanel steps={steps} paused={paused} onPauseToggle={handlePauseToggle} onReschedule={handleReschedule} />
      </div>
      <div className="ops-signal-card">
        <button type="button" onClick={handleSend} className="ops-button">
          执行发送
        </button>
        <p>当前发送状态：{sendStateLabel(sendState)}</p>
      </div>

      <div className="ops-three-column">
        <SqlReviewQueue items={sqlQueue} selectedId={selectedSqlId} onSelect={setSelectedSqlId} />
        <SqlEvidencePanel item={selectedSql} />
        <SqlReviewModal
          item={selectedSql}
          onApprove={handleApproveSql}
          onReject={handleRejectSql}
          onCreateOpportunity={handleCreateOpportunity}
        />
      </div>

      <div className="ops-signal-card">
        {lastCreatedOpportunityId ? <p>已创建商机：{lastCreatedOpportunityId}</p> : null}
        <p>当前销售回补队列：{salesRecoveryQueueLabel}</p>
      </div>
    </section>
  );
}
