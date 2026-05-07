export interface NurtureStepView {
  id: string;
  title: string;
  dueAt: string;
  status: "pending" | "paused" | "sent";
}

function stepStatusLabel(status: NurtureStepView["status"]) {
  switch (status) {
    case "pending":
      return "待执行";
    case "paused":
      return "已暂停";
    case "sent":
      return "已发送";
  }
}

export function NurtureSequencePanel(props: {
  steps: NurtureStepView[];
  paused: boolean;
  onPauseToggle: () => void;
  onReschedule: (stepId: string) => void;
}) {
  return (
    <section className="ops-panel">
      <div className="ops-action-row ops-mode-row">
        <h3>培育序列</h3>
        <button type="button" className="ops-button-secondary" onClick={props.onPauseToggle}>
          {props.paused ? "恢复序列" : "暂停序列"}
        </button>
      </div>
      <ul className="ops-sequence-list">
        {props.steps.map((step) => (
          <li key={step.id} className="ops-sequence-item">
            <div>
              <strong>{step.title}</strong>
              <div>状态：{stepStatusLabel(step.status)}</div>
              <div>时间：{step.dueAt}</div>
            </div>
            <button type="button" className="ops-button-secondary" onClick={() => props.onReschedule(step.id)}>
              改期
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
