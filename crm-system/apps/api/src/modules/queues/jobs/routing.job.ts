import { Inject, Injectable } from "@nestjs/common";
import type { DomainEventEnvelope } from "../../events/domain-events.js";
import { EventBusService } from "../../events/event-bus.service.js";
import { LeadService } from "../../lead/lead.service.js";
import { RoutingService } from "../../routing/routing.service.js";
import { WorkflowQueueService } from "../queue-runtime.service.js";

@Injectable()
export class RoutingJob {
  private readonly failureBudgetByFingerprint = new Map<string, number>();

  constructor(
    @Inject(WorkflowQueueService) private readonly queueRuntime: WorkflowQueueService,
    @Inject(EventBusService) private readonly eventBus: EventBusService,
    @Inject(LeadService) private readonly leadService: LeadService,
    @Inject(RoutingService) private readonly routingService: RoutingService
  ) {
    this.queueRuntime.registerJob({
      jobName: "routing",
      eventName: "LeadScored",
      maxAttempts: 3,
      handler: (event) => this.handle(event)
    });
  }

  failNextForFingerprint(sourceFingerprint: string, attempts = 1) {
    this.failureBudgetByFingerprint.set(sourceFingerprint, attempts);
  }

  clearFailures(sourceFingerprint: string) {
    this.failureBudgetByFingerprint.delete(sourceFingerprint);
  }

  private consumeFailure(sourceFingerprint: string) {
    const remaining = this.failureBudgetByFingerprint.get(sourceFingerprint) ?? 0;
    if (remaining <= 0) {
      return false;
    }

    if (remaining === 1) {
      this.failureBudgetByFingerprint.delete(sourceFingerprint);
    } else {
      this.failureBudgetByFingerprint.set(sourceFingerprint, remaining - 1);
    }

    return true;
  }

  private async handle(event: DomainEventEnvelope<"LeadScored">) {
    if (this.consumeFailure(event.payload.sourceFingerprint)) {
      throw new Error(`Simulated routing failure for ${event.payload.sourceFingerprint}`);
    }

    const lead = this.leadService.findById(event.payload.leadId);
    const decision = this.routingService.evaluate({
      industry: event.payload.industry,
      leadScore: event.payload.score,
      idempotencyKey: event.idempotencyKey
    });

    this.leadService.applyRoutingDecision(lead.id, {
      ownerId: decision.ownerId,
      updatedAt: new Date().toISOString()
    });

    this.eventBus.publish("Routed", {
      leadId: lead.id,
      sourceFingerprint: event.payload.sourceFingerprint,
      leadScore: event.payload.score,
      ruleId: decision.ruleId,
      ownerId: decision.ownerId,
      queueName: decision.queueName,
      reason: decision.reason,
      matchedAccountId: event.payload.matchedAccountId
    });
  }
}
