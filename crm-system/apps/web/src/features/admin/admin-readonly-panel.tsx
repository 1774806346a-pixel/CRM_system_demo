import type { MetricDefinition } from "./admin-console-data";

function cardStyle() {
  return {
    border: "1px solid #d6d9e0",
    borderRadius: 16,
    padding: 20,
    background: "#fff"
  } as const;
}

function listStyle() {
  return {
    display: "grid",
    gap: 12,
    marginTop: 16
  } as const;
}

export function AdminReadonlyPanel(props: {
  mqlSql: MetricDefinition[];
  returnReasons: MetricDefinition[];
  slaThresholds: MetricDefinition[];
}) {
  return (
    <section style={cardStyle()}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
        <div>
          <h3 style={{ margin: 0 }}>口径只读展示</h3>
          <p style={{ margin: "8px 0 0", color: "#5f6b7a" }}>只读展示当前收入运营标准口径与审核服务时限。</p>
        </div>
        <span
          style={{
            borderRadius: 999,
            padding: "6px 10px",
            background: "#eef6ff",
            color: "#1b4f91",
            fontSize: 12,
            fontWeight: 700
          }}
        >
          治理口径只读
        </span>
      </div>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(3, minmax(0, 1fr))", marginTop: 20 }}>
        <MetricGroup title="市场合格线索/销售合格线索口径" items={props.mqlSql} />
        <MetricGroup title="退回原因枚举" items={props.returnReasons} />
        <MetricGroup title="服务时限阈值" items={props.slaThresholds} />
      </div>
    </section>
  );
}

function MetricGroup(props: { title: string; items: MetricDefinition[] }) {
  return (
    <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16, background: "#fafbfc" }}>
      <h4 style={{ margin: 0 }}>{props.title}</h4>
      <div style={listStyle()}>
        {props.items.map((item) => (
          <div key={item.label}>
            <strong>{item.label}</strong>
            <p style={{ margin: "4px 0 0", color: "#44505f" }}>{item.detail}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
