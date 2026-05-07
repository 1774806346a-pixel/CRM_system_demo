import { Injectable, UnauthorizedException } from "@nestjs/common";
import type {
  InboundLeadMapping,
  MarketingSalesConnector,
  NormalizedSqlStatus,
  OutboundSqlSyncResult
} from "./connector.types.js";
import {
  ensureObject,
  normalizeLowercase,
  normalizePhone,
  normalizeWhitespace,
  readHeader
} from "./connector.types.js";

@Injectable()
export class WebhookConnectorService implements MarketingSalesConnector {
  readonly definition = {
    connectorType: "webhook" as const,
    displayName: "Webhook",
    capabilities: {
      inboundLeadWebhook: true,
      outboundSqlStatusSync: true
    },
    auth: {
      scheme: "shared-secret",
      tokenEnvVar: "WEBHOOK_SHARED_SECRET",
      secretEnvVar: "WEBHOOK_TARGET_URL",
      headerName: "x-webhook-secret"
    }
  };

  assertWebhookAuth(headers: Record<string, string | string[] | undefined>) {
    const secret = readHeader(headers, this.definition.auth.headerName);
    if (!secret) {
      throw new UnauthorizedException("Missing webhook shared secret");
    }
  }

  mapInboundLead(payload: unknown): InboundLeadMapping {
    const record = ensureObject(payload, "webhook payload");
    const externalRecordId = normalizeWhitespace(record.externalRecordId) ?? normalizeWhitespace(record.id);

    if (!externalRecordId) {
      throw new Error("webhook externalRecordId is required");
    }

    return {
      externalRecordId,
      mappedLead: {
        firstName: normalizeWhitespace(record.firstName),
        lastName: normalizeWhitespace(record.lastName),
        email: normalizeLowercase(record.email),
        phone: normalizePhone(record.phone),
        companyName: normalizeWhitespace(record.companyName) ?? "Unknown Company",
        jobTitle: normalizeWhitespace(record.jobTitle),
        sourceChannel: normalizeLowercase(record.sourceChannel) ?? "webhook",
        sourceCampaign: normalizeLowercase(record.sourceCampaign),
        sourceFingerprint: `webhook:${externalRecordId}`
      }
    };
  }

  syncSqlStatus(
    externalRecordId: string,
    sqlId: string,
    status: NormalizedSqlStatus
  ): OutboundSqlSyncResult<{
    eventType: "sql.status.updated";
    target: string;
    body: {
      sqlId: string;
      sqlReviewStatus: string;
      opportunityCreationAllowed: boolean;
      reason: string;
    };
  }> {
    return {
      connectorType: this.definition.connectorType,
      direction: "outbound",
      objectType: "sql-status",
      status: "accepted",
      externalRecordId,
      auth: this.definition.auth,
      sqlId,
      normalizedStatus: status,
      payload: {
        eventType: "sql.status.updated",
        target: externalRecordId,
        body: {
          sqlId,
          sqlReviewStatus: status.sqlReviewStatus,
          opportunityCreationAllowed: status.opportunityCreationAllowed,
          reason: status.reason
        }
      }
    };
  }
}
