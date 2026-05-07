import type { FieldMapping, RouteRule, ScoreWeight } from "./admin-console-data";

function cardStyle() {
  return {
    border: "1px solid #d6d9e0",
    borderRadius: 16,
    padding: 20,
    background: "#fff"
  } as const;
}

function gridStyle() {
  return {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 16,
    marginTop: 20
  } as const;
}

function inputStyle() {
  return {
    width: "100%",
    marginTop: 8,
    borderRadius: 10,
    border: "1px solid #cbd3dd",
    padding: "10px 12px",
    background: "#fff"
  } as const;
}

export function AdminConfigStudio(props: {
  scoreWeights: ScoreWeight[];
  routeRules: RouteRule[];
  fieldMappings: FieldMapping[];
  onWeightChange: (id: string, value: number) => void;
  onRouteChange: (id: string, value: string) => void;
  onFieldMappingChange: (id: string, value: string) => void;
  onPreview: () => void;
}) {
  return (
    <section style={cardStyle()}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
        <div>
          <h3 style={{ margin: 0 }}>配置中心</h3>
          <p style={{ margin: "8px 0 0", color: "#5f6b7a" }}>
            维护评分权重、路由规则与字段映射，并进入发布预览。
          </p>
        </div>
        <button
          type="button"
          onClick={props.onPreview}
          style={{
            borderRadius: 10,
            border: "1px solid #102a43",
            background: "#102a43",
            color: "#fff",
            padding: "10px 14px",
            fontWeight: 700
          }}
        >
          生成发布预览
        </button>
      </div>

      <div style={gridStyle()}>
        <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16 }}>
          <h4 style={{ marginTop: 0 }}>评分权重</h4>
          {props.scoreWeights.map((item) => (
            <label key={item.id} style={{ display: "block", marginTop: 14 }}>
              {item.label} 评分权重
              <input
                type="number"
                value={item.value}
                min={0}
                max={100}
                aria-label={`${item.label} 评分权重`}
                onChange={(event) => props.onWeightChange(item.id, Number(event.target.value))}
                style={inputStyle()}
              />
            </label>
          ))}
        </article>

        <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16 }}>
          <h4 style={{ marginTop: 0 }}>路由规则</h4>
          {props.routeRules.map((item) => (
            <label key={item.id} style={{ display: "block", marginTop: 14 }}>
              {item.label} 路由
              <input
                type="text"
                value={item.destination}
                aria-label={`${item.label} 路由`}
                onChange={(event) => props.onRouteChange(item.id, event.target.value)}
                style={inputStyle()}
              />
              <span style={{ display: "block", marginTop: 6, color: "#5f6b7a", fontSize: 13 }}>
                条件：{item.condition}
              </span>
            </label>
          ))}
        </article>

        <article style={{ border: "1px solid #edf0f4", borderRadius: 12, padding: 16 }}>
          <h4 style={{ marginTop: 0 }}>字段映射</h4>
          {props.fieldMappings.map((item) => (
            <label key={item.id} style={{ display: "block", marginTop: 14 }}>
              {item.label}
              <input
                type="text"
                value={item.target}
                aria-label={item.label}
                onChange={(event) => props.onFieldMappingChange(item.id, event.target.value)}
                style={inputStyle()}
              />
              <span style={{ display: "block", marginTop: 6, color: "#5f6b7a", fontSize: 13 }}>
                来源字段：{item.source}
              </span>
            </label>
          ))}
        </article>
      </div>
    </section>
  );
}
