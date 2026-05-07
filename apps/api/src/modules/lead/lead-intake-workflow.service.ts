import { Inject, Injectable } from "@nestjs/common";
import { EventBusService } from "../events/event-bus.service.js";
import type { LeadEntity, LeadIntakeEvent } from "./lead.entity.js";

export interface LeadEnrichmentDispatch {
  leadId: string;
  queuedAt: string;
  status: "queued";
}

@Injectable()
export class LeadIntakeWorkflowService {
  private readonly intakeEvents: LeadIntakeEvent[] = [];
  private readonly enrichmentDispatches = new Map<string, LeadEnrichmentDispatch>();

  constructor(@Inject(EventBusService) private readonly eventBus: EventBusService) {}

  dispatchLeadCaptured(lead: LeadEntity) {
    const intakeEvent: LeadIntakeEvent = {
      type: "LeadCaptured",
      leadId: lead.id,
      at: lead.createdAt.toISOString(),
      sourceFingerprint: lead.sourceFingerprint
    };

    this.intakeEvents.push(intakeEvent);
    this.enrichmentDispatches.set(lead.id, {
      leadId: lead.id,
      queuedAt: new Date().toISOString(),
      status: "queued"
    });
    this.eventBus.publish("LeadCaptured", {
      leadId: lead.id,
      tenantId: lead.tenantId,
      sourceFingerprint: lead.sourceFingerprint,
      companyName: lead.companyName,
      emailDomain: lead.emailDomain,
      sourceChannel: lead.sourceChannel,
      sourceCampaign: lead.sourceCampaign,
      createdAt: lead.createdAt.toISOString()
    });

    return {
      intakeEvent,
      asyncEnrichmentQueued: true
    };
  }

  findEnrichmentDispatch(leadId: string) {
    return this.enrichmentDispatches.get(leadId);
  }
}
