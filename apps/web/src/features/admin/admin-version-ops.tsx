import type { ConflictRecord, VersionRecord } from "./admin-console-data";

function cardStyle() {
  return {
    border: "1px solid #d6d9e0",
    borderRadius: 16,
    padding: 20,
    background: "#fff"
  } as const;
}

function statusColor(status: VersionRecord["status"] | ConflictRecord["status"]) {
  switch (status) {
    case "LIVE":
    case "APPROVED":
      return { background: "#e8f7ed", color: "#17653a" };
    case "CANDIDATE":
      return { background: "#eef6ff", color: "#1b4f91" };
    case "REJECTED":
      return { background: "#fdeaea", color: "#a12626" };
    default:
      return { background: "#fff6df", color: "#8a5a00" };
  }
}

function badgeStyle(status: VersionRecord["status"] | ConflictRecord["status"]) {
  const color = statusColor(status);
  return {
    ...color,
    borderRadius: 999,
    padding: "6px 10px",
    fontSize: 12,
    fontWeight: 700
  } as const;
}

export function AdminVersionOps(props: {
  promptVersions: VersionRecord[];
  ruleVersions: VersionRecord[];
  conflicts: ConflictRecord[];
  onPromotePrompt: (id: string) => void;
  onPromoteRule: (id: string) => void;
  onApproveConflict: (id: string) => void;
  onRejectConflict: (id: string) => void;
}) {
  return (
    <section style={cardStyle()}>
      <div>
        <h3 style={{ margin: 0 }}>提示词版本、规则版本与冲突队列</h3>
        <p style={{ margin: "8px 0 0", color: "#5f6b7a" }}>
          在发布前查看候选版本，处理冲突队列，并提供审批入口。
        </p>
      </div>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(3, minmax(0, 1fr))", marginTop: 20 }}>
        <VersionPanel
          title="提示词版本"
          items={props.promptVersions}
          actionLabel="设为候选发布"
          onPromote={props.onPromotePrompt}
        />
        <VersionPanel
          title="规则版本"
          items={props.ruleVersions}
          actionLabel="设为候选规则"
          onPromote={props.onPromoteRule}
        />
        <ConflictPanel
          conflicts={props.conflicts}
          onApprove={props.onApproveConflict}
          onReject={props.onRejectConflict}
        />
      </div>
    </section>
  );
}

function VersionPanel(props: {
  title: string;
  items: VersionRecord[];
  actionLabel: string;
  onPromote: (id: string) => void;
}) {
  return (
    <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16, background: "#fafbfc" }}>
      <h4 style={{ marginTop: 0 }}>{props.title}</h4>
      <div style={{ display: "grid", gap: 12 }}>
        {props.items.map((item) => (
          <div key={item.id} style={{ border: "1px solid #dde3ea", borderRadius: 12, padding: 14, background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <strong>{item.name}</strong>
              <span style={badgeStyle(item.status)}>{statusLabel(item.status)}</span>
            </div>
            <p style={{ margin: "8px 0", color: "#44505f" }}>{item.summary}</p>
            <p style={{ margin: "0 0 10px", color: "#5f6b7a", fontSize: 13 }}>更新时间：{item.updatedAt}</p>
            <button
              type="button"
              onClick={() => props.onPromote(item.id)}
              style={{
                borderRadius: 10,
                border: "1px solid #c6d0dc",
                padding: "8px 12px",
                background: "#fff"
              }}
            >
              {props.actionLabel}
            </button>
          </div>
        ))}
      </div>
    </article>
  );
}

function ConflictPanel(props: {
  conflicts: ConflictRecord[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  return (
    <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16, background: "#fafbfc" }}>
      <h4 style={{ marginTop: 0 }}>冲突队列</h4>
      <div style={{ display: "grid", gap: 12 }}>
        {props.conflicts.map((item) => (
          <div key={item.id} style={{ border: "1px solid #dde3ea", borderRadius: 12, padding: 14, background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <strong>{item.id}</strong>
              <span style={badgeStyle(item.status)}>{statusLabel(item.status)}</span>
            </div>
            <p style={{ margin: "8px 0", color: "#44505f" }}>{item.entity}</p>
            <p style={{ margin: "0 0 8px", color: "#5f6b7a" }}>{item.impact}</p>
            <p style={{ margin: "0 0 12px", color: "#5f6b7a", fontSize: 13 }}>负责人：{item.owner}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => props.onApprove(item.id)}
                style={{ borderRadius: 10, border: "1px solid #17653a", background: "#fff", padding: "8px 12px" }}
              >
                批准冲突 {item.id}
              </button>
              <button
                type="button"
                onClick={() => props.onReject(item.id)}
                style={{ borderRadius: 10, border: "1px solid #a12626", background: "#fff", padding: "8px 12px" }}
              >
                驳回冲突 {item.id}
              </button>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

function statusLabel(status: VersionRecord["status"] | ConflictRecord["status"]) {
  switch (status) {
    case "LIVE":
      return "线上";
    case "APPROVED":
      return "已批准";
    case "CANDIDATE":
      return "候选";
    case "REJECTED":
      return "已驳回";
    default:
      return "草稿";
  }
}
