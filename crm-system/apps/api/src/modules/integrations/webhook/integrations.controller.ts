import { BadRequestException, Body, Controller, Get, Headers, Inject, Param, Post } from "@nestjs/common";
import { LeadService } from "../../lead/lead.service.js";
import { defaultMetricsRegistry } from "../../observability/metrics.js";
import { SqlReviewService } from "../../sql-review/sql-review.service.js";
import type { NormalizedSqlStatus } from "./connector.types.js";
import { IntegrationsRegistryService } from "./integrations-registry.service.js";

@Controller("integrations")
export class IntegrationsController {
  constructor(
    @Inject(IntegrationsRegistryService) private readonly registry: IntegrationsRegistryService,
    @Inject(LeadService) private readonly leadService: LeadService,
    @Inject(SqlReviewService) private readonly sqlReviewService: SqlReviewService
  ) {}

  @Get("connectors")
  listConnectors() {
    return {
      connectors: this.registry.listDefinitions()
    };
  }

  @Post("webhooks/:connectorType/leads")
  async ingestLeadWebhook(
    @Param("connectorType") connectorType: string,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: unknown
  ) {
    const startedAt = Date.now();

    try {
      const connector = this.registry.getLeadWebhookConnector(connectorType);
      connector.assertWebhookAuth?.(headers);

      const mapping = connector.mapInboundLead?.(body);
      if (!mapping) {
        throw new BadRequestException(`Connector ${connectorType} did not return a lead mapping`);
      }

      const result = {
        connectorType: connector.definition.connectorType,
        direction: "inbound" as const,
        objectType: "lead" as const,
        externalRecordId: mapping.externalRecordId,
        mappedLead: mapping.mappedLead,
        leadResult: await this.leadService.create(mapping.mappedLead)
      };

      this.recordConnectorMetric(connector.definition.connectorType, "inbound", "lead", "success", startedAt);
      return result;
    } catch (error) {
      this.recordConnectorMetric(connectorType, "inbound", "lead", "error", startedAt);
      throw error;
    }
  }

  @Post("sync/:connectorType/sqls/:id/status")
  syncSqlStatus(
    @Param("connectorType") connectorType: string,
    @Param("id") sqlId: string,
    @Body() body: { externalRecordId?: string }
  ) {
    const startedAt = Date.now();

    try {
      const externalRecordId = body?.externalRecordId?.trim();
      if (!externalRecordId) {
        throw new BadRequestException("externalRecordId is required");
      }

      const status = this.sqlReviewService.getStatus(sqlId);
      const eligibility = this.sqlReviewService.getOpportunityEligibility(sqlId);
      const connector = this.registry.getSqlSyncConnector(connectorType);
      const normalizedStatus: NormalizedSqlStatus = {
        sqlReviewStatus: status.sqlReviewStatus,
        opportunityCreationAllowed: eligibility.allowed,
        reason: eligibility.reason === "SQL_APPROVED" ? "SQL_APPROVED" : "SQL_NOT_APPROVED"
      };
      const result = connector.syncSqlStatus(externalRecordId, sqlId, normalizedStatus);

      this.recordConnectorMetric(connector.definition.connectorType, "outbound", "sql-status", "success", startedAt);
      return result;
    } catch (error) {
      this.recordConnectorMetric(connectorType, "outbound", "sql-status", "error", startedAt);
      throw error;
    }
  }

  private recordConnectorMetric(
    connectorType: string,
    direction: "inbound" | "outbound",
    objectType: string,
    outcome: "success" | "error",
    startedAt: number
  ) {
    defaultMetricsRegistry.incrementCounter("external_connector_requests_total", {
      connectorType,
      direction,
      objectType,
      outcome
    });
    defaultMetricsRegistry.observeHistogram("external_connector_latency_ms", Date.now() - startedAt, {
      connectorType,
      direction,
      objectType,
      outcome
    });
  }
}
