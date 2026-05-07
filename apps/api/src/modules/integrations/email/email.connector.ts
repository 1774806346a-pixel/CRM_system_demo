import { Injectable } from "@nestjs/common";
import type {
  MarketingSalesConnector,
  NormalizedSqlStatus,
  OutboundSqlSyncResult
} from "../webhook/connector.types.js";

@Injectable()
export class EmailConnectorService implements MarketingSalesConnector {
  readonly definition = {
    connectorType: "email" as const,
    displayName: "Email",
    capabilities: {
      inboundLeadWebhook: false,
      outboundSqlStatusSync: true
    },
    auth: {
      scheme: "api-key",
      tokenEnvVar: "EMAIL_API_KEY",
      secretEnvVar: "EMAIL_FROM_ADDRESS",
      headerName: "x-email-api-key"
    }
  };

  syncSqlStatus(
    externalRecordId: string,
    sqlId: string,
    status: NormalizedSqlStatus
  ): OutboundSqlSyncResult<{
    template: "sql-status-update";
    to: string;
    subject: string;
    variables: {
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
        template: "sql-status-update",
        to: externalRecordId,
        subject: `SQL status updated: ${status.sqlReviewStatus}`,
        variables: {
          sqlId,
          sqlReviewStatus: status.sqlReviewStatus,
          opportunityCreationAllowed: status.opportunityCreationAllowed,
          reason: status.reason
        }
      }
    };
  }
}
