import type { RoiMetricsResponse } from "./api";

interface RoiSummaryCardsProps {
  data: RoiMetricsResponse;
}

const statusColors = {
  good: { background: "#e8f8ee", text: "#156b39" },
  warning: { background: "#fff4db", text: "#8b5e00" },
  danger: { background: "#ffe7e7", text: "#9b1c1c" }
};

export function RoiSummaryCards(props: RoiSummaryCardsProps) {
  return (
    <section style={{ border: "1px solid #d7dde8", borderRadius: 16, padding: 16, background: "#fff" }}>
      <div>
        <h3 style={{ margin: 0 }}>投资回报概览</h3>
        <p style={{ margin: "8px 0 0", color: "#4b5b74" }}>默认阈值直接显示在卡片上，方便运营节奏巡检。</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginTop: 16 }}>
        {props.data.cards.map((card) => (
          <article
            key={card.id}
            style={{ border: "1px solid #e2e8f0", borderRadius: 14, padding: 14, background: "#fbfdff" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <strong>{card.title}</strong>
              <span
                style={{
                  borderRadius: 999,
                  padding: "4px 8px",
                  background: statusColors[card.status].background,
                  color: statusColors[card.status].text
                }}
              >
                {card.statusLabel}
              </span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 14 }}>{card.value}</div>
            <p style={{ margin: "10px 0 0", color: "#4b5b74" }}>{card.helper}</p>
            <p style={{ margin: "8px 0 0", color: "#6c7a90" }}>{card.thresholdLabel}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
