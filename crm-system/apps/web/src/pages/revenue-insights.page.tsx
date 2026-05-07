import { useEffect, useState } from "react";
import { AccountConversionTable } from "../features/insights/account-conversion-table";
import { AiCostTable } from "../features/insights/ai-cost-table";
import {
  ALL_FILTER_VALUE,
  fetchAccountConversion,
  fetchAiCostMetrics,
  fetchFunnelSnapshot,
  fetchRoiMetrics,
  fetchSourceEfficiency,
  insightFilterOptions,
  type AccountConversionResponse,
  type AiCostMetricsResponse,
  type FunnelSnapshotResponse,
  type InsightRangeDays,
  type InsightsQuery,
  type RoiMetricsResponse,
  type SourceEfficiencyResponse
} from "../features/insights/api";
import { InsightsFilterBar } from "../features/insights/filter-bar";
import { FunnelChart } from "../features/insights/funnel-chart";
import { RoiSummaryCards } from "../features/insights/roi-summary-cards";
import { SourceEfficiencyTable } from "../features/insights/source-efficiency-table";

export function RevenueInsightsPage(props: { apiBaseUrl: string }) {
  const [rangeDays, setRangeDays] = useState<InsightRangeDays>(30);
  const [industry, setIndustry] = useState(ALL_FILTER_VALUE);
  const [source, setSource] = useState(ALL_FILTER_VALUE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [funnelData, setFunnelData] = useState<FunnelSnapshotResponse | null>(null);
  const [sourceEfficiency, setSourceEfficiency] = useState<SourceEfficiencyResponse | null>(null);
  const [accountConversion, setAccountConversion] = useState<AccountConversionResponse | null>(null);
  const [roiMetrics, setRoiMetrics] = useState<RoiMetricsResponse | null>(null);
  const [aiCostMetrics, setAiCostMetrics] = useState<AiCostMetricsResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    const query: InsightsQuery = { rangeDays, industry, source };

    setLoading(true);
    setError(null);

    Promise.all([
      fetchFunnelSnapshot(props.apiBaseUrl, query),
      fetchSourceEfficiency(props.apiBaseUrl, query),
      fetchAccountConversion(props.apiBaseUrl, query),
      fetchRoiMetrics(props.apiBaseUrl, query),
      fetchAiCostMetrics(props.apiBaseUrl, query)
    ])
      .then(([nextFunnel, nextSourceEfficiency, nextAccountConversion, nextRoiMetrics, nextAiCostMetrics]) => {
        if (cancelled) {
          return;
        }

        setFunnelData(nextFunnel);
        setSourceEfficiency(nextSourceEfficiency);
        setAccountConversion(nextAccountConversion);
        setRoiMetrics(nextRoiMetrics);
        setAiCostMetrics(nextAiCostMetrics);
      })
      .catch(() => {
        if (!cancelled) {
          setError("经营洞察数据暂时不可用，请稍后重试。");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [industry, props.apiBaseUrl, rangeDays, source]);

  return (
    <section style={{ display: "grid", gap: 20 }}>
      <div>
        <h2 style={{ marginBottom: 8 }}>经营洞察</h2>
        <p style={{ margin: 0, color: "#4b5b74" }}>
          聚合漏斗、来源效率、账户转化、投资回报与智能成本护栏，默认展示近 30 天。
        </p>
      </div>

      <InsightsFilterBar
        rangeDays={rangeDays}
        industry={industry}
        source={source}
        industries={insightFilterOptions.industries}
        sources={insightFilterOptions.sources}
        onRangeChange={setRangeDays}
        onIndustryChange={setIndustry}
        onSourceChange={setSource}
      />

      {loading ? <p>正在加载经营洞察...</p> : null}
      {error ? <p>{error}</p> : null}

      {funnelData && sourceEfficiency ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}>
          <FunnelChart data={funnelData} />
          <SourceEfficiencyTable data={sourceEfficiency} />
        </div>
      ) : null}

      {accountConversion ? <AccountConversionTable data={accountConversion} /> : null}
      {roiMetrics ? <RoiSummaryCards data={roiMetrics} /> : null}
      {aiCostMetrics ? <AiCostTable data={aiCostMetrics} /> : null}
    </section>
  );
}
