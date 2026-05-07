import { Injectable, UnauthorizedException } from "@nestjs/common";
import type {
  InboundLeadMapping,
  MarketingSalesConnector,
  NormalizedSqlStatus,
  OutboundSqlSyncResult
} from "../webhook/connector.types.js";
import {
  ensureObject,
  normalizeLowercase,
  normalizePhone,
  normalizeWhitespace,
  readHeader
} from "../webhook/connector.types.js";

@Injectable()
export class HubspotConnectorService implements MarketingSalesConnector {
  readonly definition = {
    connectorType: "hubspot" as const,
    displayName: "HubSpot",
    capabilities: {
      inboundLeadWebhook: true,
      outboundSqlStatusSync: true
    },
    auth: {
      scheme: "bearer+signature",
      tokenEnvVar: "HUBSPOT_ACCESS_TOKEN",
      secretEnvVar: "HUBSPOT_WEBHOOK_SECRET",
      headerName: "x-hubspot-signature-v3"
    }
  };

  assertWebhookAuth(headers: Record<string, string | string[] | undefined>) {
    const signature = readHeader(headers, this.definition.auth.headerName);
    if (!signature) {
      throw new UnauthorizedException("Missing HubSpot webhook signature");
    }
  }

  mapInboundLead(payload: unknown): InboundLeadMapping {
    const envelope = ensureObject(payload, "hubspot payload");
    const properties = ensureObject(envelope.properties, "hubspot properties");
    const externalRecordId = normalizeWhitespace(envelope.objectId);

    if (!externalRecordId) {
      throw new Error("hubspot objectId is required");
    }

    return {
      externalRecordId,
      mappedLead: {
        firstName: normalizeWhitespace(properties.firstname),
        lastName: normalizeWhitespace(properties.lastname),
        email: normalizeLowercase(properties.email),
        phone: normalizePhone(properties.phone),
        companyName: normalizeWhitespace(properties.company) ?? "Unknown Company",
        jobTitle: normalizeWhitespace(properties.jobtitle),
        sourceChannel: normalizeLowercase(properties.hs_analytics_source) ?? "hubspot",
        sourceCampaign: normalizeLowercase(properties.utm_campaign),
        sourceFingerprint: `hubspot:${externalRecordId}`
      }
    };
  }

  syncSqlStatus(
    externalRecordId: string,
    sqlId: string,
    status: NormalizedSqlStatus
  ): OutboundSqlSyncResult<{
    objectType: "contact";
    objectId: string;
    properties: {
      hs_lead_status: string;
      crm_sql_allowed: boolean;
      crm_sql_reason: string;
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
        objectType: "contact",
        objectId: externalRecordId,
        properties: {
          hs_lead_status: status.sqlReviewStatus,
          crm_sql_allowed: status.opportunityCreationAllowed,
          crm_sql_reason: status.reason
        }
      }
    };
  }
}
