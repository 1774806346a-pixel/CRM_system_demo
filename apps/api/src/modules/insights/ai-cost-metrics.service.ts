import { Inject, Injectable } from "@nestjs/common";
import { InsightsQuery, type InsightRangeDays, type InsightStatus, type InsightsQueryParams } from "./insights.query.js";

export interface AiCostMetricRow {
  scope: string;
  scopeLabel: string;
  costUsd: number;
  budgetUsd: number;
  usageRate: number;
  status: InsightStatus;
  statusLabel: string;
  unitCostLabel: string;
}

export interface AiCostMetricsResponse {
  generatedAt: string;
  rangeDays: InsightRangeDays;
  rows: AiCostMetricRow[];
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

function getBudgets(rangeDays: InsightRangeDays) {
  if (rangeDays === 90) {
    return {
      lead: 2500,
      sql: 2800,
      opportunity: 3200
    };
  }

  if (rangeDays === 30) {
    return {
      lead: 1200,
      sql: 1300,
      opportunity: 1500
    };
  }

  return {
    lead: 450,
    sql: 500,
    opportunity: 650
  };
}

@Injectable()
export class AiCostMetricsService {
  constructor(@Inject(InsightsQuery) private readonly insightsQuery: InsightsQuery) {}

  getMetrics(query: InsightsQueryParams): AiCostMetricsResponse {
    const rows = this.insightsQuery.getSourceRows(query);
    const totals = rows.reduce(
      (accumulator, row) => ({
        validLeadCount: accumulator.validLeadCount + row.validLeadCount,
        sqlCount: accumulator.sqlCount + row.sqlCount,
        opportunityCount: accumulator.opportunityCount + row.opportunityCount
      }),
      {
        validLeadCount: 0,
        sqlCount: 0,
        opportunityCount: 0
      }
    );

    const leadCost = totals.validLeadCount * 24;
    const sqlCost = totals.sqlCount * 115;
    const opportunityCost = totals.opportunityCount * 210;
    const budgets = getBudgets(query.rangeDays);

    const leadUsageRate = leadCost / budgets.lead;
    const sqlUsageRate = sqlCost / budgets.sql;
    const opportunityUsageRate = opportunityCost / budgets.opportunity;

    const leadStatus = deriveStatus(leadUsageRate);
    const sqlStatus = deriveStatus(sqlUsageRate);
    const opportunityStatus = deriveStatus(opportunityUsageRate);

    return {
      generatedAt: "2026-05-06T18:00:00.000Z",
      rangeDays: query.rangeDays,
      rows: [
        {
          scope: "lead",
          scopeLabel: "Lead 分诊",
          costUsd: leadCost,
          budgetUsd: budgets.lead,
          usageRate: leadUsageRate,
          status: leadStatus.status,
          statusLabel: leadStatus.statusLabel,
          unitCostLabel: "$24 / 有效线索"
        },
        {
          scope: "sql",
          scopeLabel: "SQL 审核",
          costUsd: sqlCost,
          budgetUsd: budgets.sql,
          usageRate: sqlUsageRate,
          status: sqlStatus.status,
          statusLabel: sqlStatus.statusLabel,
          unitCostLabel: "$115 / SQL"
        },
        {
          scope: "opportunity",
          scopeLabel: "Opportunity 摘要",
          costUsd: opportunityCost,
          budgetUsd: budgets.opportunity,
          usageRate: opportunityUsageRate,
          status: opportunityStatus.status,
          statusLabel: opportunityStatus.statusLabel,
          unitCostLabel: "$210 / 商机"
        }
      ]
    };
  }
}
