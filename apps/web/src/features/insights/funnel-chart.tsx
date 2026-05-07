import type { FunnelSnapshotResponse } from "./api";

interface FunnelChartProps {
  data: FunnelSnapshotResponse;
}

const stages = [
  { key: "validLeadCount", label: "有效线索" },
  { key: "mqlCount", label: "市场合格线索" },
  { key: "sqlCount", label: "销售合格线索" },
  { key: "opportunityCount", label: "商机" },
  { key: "winCount", label: "赢单" }
] as const;

export function FunnelChart(props: FunnelChartProps) {
  const peak = Math.max(props.data.totals.validLeadCount, 1);

  return (
    <section style={{ border: "1px solid #d7dde8", borderRadius: 16, padding: 16, background: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
        <div>
          <h3 style={{ margin: 0 }}>漏斗健康</h3>
          <p style={{ margin: "8px 0 0", color: "#4b5b74" }}>首触归因口径，按当前筛选条件汇总。</p>
        </div>
        <strong>{props.data.rows.length} 个来源</strong>
      </div>

      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {stages.map((stage) => {
          const value = props.data.totals[stage.key];
          const width = `${Math.max(16, (value / peak) * 100)}%`;

          return (
            <div key={stage.key}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <span>{stage.label}</span>
                <strong>{value}</strong>
              </div>
              <div style={{ height: 12, background: "#edf2f7", borderRadius: 999, overflow: "hidden", marginTop: 6 }}>
                <div
                  style={{
                    width,
                    height: "100%",
                    borderRadius: 999,
                    background: "linear-gradient(90deg, #0f4c81 0%, #2a7bd6 100%)"
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
