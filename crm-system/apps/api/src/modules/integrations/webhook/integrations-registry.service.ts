import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { EmailConnectorService } from "../email/email.connector.js";
import { HubspotConnectorService } from "../hubspot/hubspot.connector.js";
import { SalesforceConnectorService } from "../salesforce/salesforce.connector.js";
import type { ConnectorType, MarketingSalesConnector } from "./connector.types.js";
import { WebhookConnectorService } from "./webhook.connector.js";

@Injectable()
export class IntegrationsRegistryService {
  private readonly connectors: MarketingSalesConnector[];

  constructor(
    @Inject(HubspotConnectorService) hubspotConnector: HubspotConnectorService,
    @Inject(SalesforceConnectorService) salesforceConnector: SalesforceConnectorService,
    @Inject(EmailConnectorService) emailConnector: EmailConnectorService,
    @Inject(WebhookConnectorService) webhookConnector: WebhookConnectorService
  ) {
    this.connectors = [hubspotConnector, salesforceConnector, emailConnector, webhookConnector];
  }

  listDefinitions() {
    return this.connectors.map((connector) => connector.definition);
  }

  getLeadWebhookConnector(connectorType: string) {
    const connector = this.getConnector(connectorType);
    if (!connector.definition.capabilities.inboundLeadWebhook || !connector.mapInboundLead) {
      throw new NotFoundException(`Connector ${connectorType} does not support inbound lead webhooks`);
    }

    return connector;
  }

  getSqlSyncConnector(connectorType: string) {
    const connector = this.getConnector(connectorType);
    if (!connector.definition.capabilities.outboundSqlStatusSync) {
      throw new NotFoundException(`Connector ${connectorType} does not support SQL status sync`);
    }

    return connector;
  }

  private getConnector(connectorType: string) {
    const connector = this.connectors.find(
      (candidate) => candidate.definition.connectorType === (connectorType as ConnectorType)
    );

    if (!connector) {
      throw new NotFoundException(`Connector ${connectorType} not found`);
    }

    return connector;
  }
}
