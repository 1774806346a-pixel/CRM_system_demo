import { ALL_FILTER_VALUE, type InsightRangeDays } from "./api";

interface FilterBarProps {
  rangeDays: InsightRangeDays;
  industry: string;
  source: string;
  industries: string[];
  sources: Array<{ value: string; label: string }>;
  onRangeChange: (rangeDays: InsightRangeDays) => void;
  onIndustryChange: (industry: string) => void;
  onSourceChange: (source: string) => void;
}

const rangeOptions: InsightRangeDays[] = [7, 30, 90];

export function InsightsFilterBar(props: FilterBarProps) {
  return (
    <section
      style={{
        display: "grid",
        gap: 16,
        padding: 16,
        border: "1px solid #d7dde8",
        borderRadius: 16,
        background: "linear-gradient(135deg, #f7fbff 0%, #ffffff 100%)"
      }}
    >
      <div>
        <strong>时间范围</strong>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {rangeOptions.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={props.rangeDays === option}
              onClick={() => props.onRangeChange(option)}
              style={{
                padding: "8px 12px",
                borderRadius: 999,
                border: props.rangeDays === option ? "2px solid #0f4c81" : "1px solid #b8c4d6",
                background: props.rangeDays === option ? "#e4f1ff" : "#fff"
              }}
            >
              {`近 ${option} 天`}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 220px))", gap: 16 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span>行业</span>
          <select value={props.industry} onChange={(event) => props.onIndustryChange(event.target.value)} aria-label="行业">
            <option value={ALL_FILTER_VALUE}>全部行业</option>
            {props.industries.map((industry) => (
              <option key={industry} value={industry}>
                {industry}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span>来源</span>
          <select value={props.source} onChange={(event) => props.onSourceChange(event.target.value)} aria-label="来源">
            <option value={ALL_FILTER_VALUE}>全部来源</option>
            {props.sources.map((source) => (
              <option key={source.value} value={source.value}>
                {source.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
