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
export class SalesforceConnectorService implements MarketingSalesConnector {
  readonly definition = {
    connectorType: "salesforce" as const,
    displayName: "Salesforce",
    capabilities: {
      inboundLeadWebhook: true,
      outboundSqlStatusSync: true
    },
    auth: {
      scheme: "oauth2-bearer",
      tokenEnvVar: "SALESFORCE_ACCESS_TOKEN",
      secretEnvVar: "SALESFORCE_INSTANCE_URL",
      headerName: "authorization"
    }
  };

  assertWebhookAuth(headers: Record<string, string | string[] | undefined>) {
    const authorization = readHeader(headers, this.definition.auth.headerName);
    if (!authorization?.toLowerCase().startsWith("bearer ")) {
      throw new UnauthorizedException("Missing Salesforce bearer token");
    }
  }

  mapInboundLead(payload: unknown): InboundLeadMapping {
    const record = ensureObject(payload, "salesforce payload");
    const externalRecordId = normalizeWhitespace(record.Id);

    if (!externalRecordId) {
      throw new Error("salesforce Id is required");
    }

    return {
      externalRecordId,
      mappedLead: {
        firstName: normalizeWhitespace(record.FirstName),
        lastName: normalizeWhitespace(record.LastName),
        email: normalizeLowercase(record.Email),
        phone: normalizePhone(record.Phone),
        companyName: normalizeWhitespace(record.Company) ?? "Unknown Company",
        jobTitle: normalizeWhitespace(record.Title),
        sourceChannel: normalizeLowercase(record.LeadSource) ?? "salesforce",
        sourceCampaign: normalizeLowercase(record.CampaignName),
        sourceFingerprint: `salesforce:${externalRecordId}`
      }
    };
  }

  syncSqlStatus(
    externalRecordId: string,
    sqlId: string,
    status: NormalizedSqlStatus
  ): OutboundSqlSyncResult<{
    objectType: "Lead";
    objectId: string;
    fields: {
      Status: string;
      SQL_Eligible__c: boolean;
      SQL_Eligibility_Reason__c: string;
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
        objectType: "Lead",
        objectId: externalRecordId,
        fields: {
          Status: status.sqlReviewStatus,
          SQL_Eligible__c: status.opportunityCreationAllowed,
          SQL_Eligibility_Reason__c: status.reason
        }
      }
    };
  }
}
