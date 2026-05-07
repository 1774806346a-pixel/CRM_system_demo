import { Inject, Injectable } from "@nestjs/common";
import { InsightsQuery, type InsightRangeDays, type InsightStatus, type InsightsQueryParams } from "./insights.query.js";

export interface RoiMetricCard {
  id: string;
  title: string;
  value: string;
  helper: string;
  thresholdLabel: string;
  status: InsightStatus;
  statusLabel: string;
}

export interface RoiMetricsResponse {
  generatedAt: string;
  rangeDays: InsightRangeDays;
  cards: RoiMetricCard[];
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(amount);
}

function formatDecimal(amount: number) {
  return amount.toFixed(1);
}

function deriveStatus(ratio: number): { status: InsightStatus; statusLabel: string } {
  if (ratio <= 0.75) {
    return { status: "good", statusLabel: "健康" };
  }
  if (ratio <= 1) {
    return { status: "warning", statusLabel: "逼近阈值" };
  }
  return { status: "danger", statusLabel: "超阈值" };
}

@Injectable()
export class RoiMetricsService {
  constructor(@Inject(InsightsQuery) private readonly insightsQuery: InsightsQuery) {}

  getMetrics(query: InsightsQueryParams): RoiMetricsResponse {
    const rows = this.insightsQuery.getSourceRows(query);
    const pipelineAmount = rows.reduce((total, row) => total + row.pipelineAmount, 0);
    const spendAmount = rows.reduce((total, row) => total + row.spendAmount, 0);
    const sqlCount = rows.reduce((total, row) => total + row.sqlCount, 0);
    const opportunityCount = rows.reduce((total, row) => total + row.opportunityCount, 0);
    const hoursSaved = rows.length * 6 + query.rangeDays / 10;
    const roiMultiple = spendAmount === 0 ? 0 : pipelineAmount / spendAmount;
    const costPerSql = sqlCount === 0 ? 0 : spendAmount / sqlCount;
    const costPerOpportunity = opportunityCount === 0 ? 0 : spendAmount / opportunityCount;

    const pipelineStatus = deriveStatus(220000 / Math.max(pipelineAmount, 1));
    const sqlStatus = deriveStatus(costPerSql / 3500);
    const opportunityStatus = deriveStatus(costPerOpportunity / 9000);
    const hoursStatus = deriveStatus(8 / Math.max(hoursSaved, 1));

    return {
      generatedAt: "2026-05-06T18:00:00.000Z",
      rangeDays: query.rangeDays,
      cards: [
        {
          id: "pipeline",
          title: "新增 Pipeline",
          value: formatCurrency(pipelineAmount),
          helper: `${rows.length} 个来源贡献`,
          thresholdLabel: "默认阈值 >= $220k",
          status: pipelineStatus.status,
          statusLabel: pipelineStatus.statusLabel
        },
        {
          id: "cost-per-sql",
          title: "每 SQL 成本",
          value: formatCurrency(costPerSql),
          helper: `${sqlCount} 条 SQL`,
          thresholdLabel: "默认阈值 <= $3.5k",
          status: sqlStatus.status,
          statusLabel: sqlStatus.statusLabel
        },
        {
          id: "cost-per-opportunity",
          title: "每 Opportunity 成本",
          value: formatCurrency(costPerOpportunity),
          helper: `${opportunityCount} 个商机`,
          thresholdLabel: "默认阈值 <= $9k",
          status: opportunityStatus.status,
          statusLabel: opportunityStatus.statusLabel
        },
        {
          id: "hours-saved",
          title: "人均节省工时",
          value: `${formatDecimal(hoursSaved)}h`,
          helper: `ROI ${formatDecimal(roiMultiple)}x`,
          thresholdLabel: "默认阈值 >= 8h / 人",
          status: hoursStatus.status,
          statusLabel: hoursStatus.statusLabel
        }
      ]
    };
  }
}
