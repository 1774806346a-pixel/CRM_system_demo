import { Inject, Injectable } from "@nestjs/common";
import { AccountMatchService } from "../../account-match/account-match.service.js";
import { EnrichLeadUseCase } from "../../ai/use-cases/enrich-lead.usecase.js";
import { ScoreLeadUseCase } from "../../ai/use-cases/score-lead.usecase.js";
import type { DomainEventEnvelope } from "../../events/domain-events.js";
import { EventBusService } from "../../events/event-bus.service.js";
import { LeadService } from "../../lead/lead.service.js";
import { WorkflowQueueService } from "../queue-runtime.service.js";

@Injectable()
export class LeadEnrichmentJob {
  private readonly failureBudgetByFingerprint = new Map<string, number>();

  constructor(
    @Inject(WorkflowQueueService) private readonly queueRuntime: WorkflowQueueService,
    @Inject(EventBusService) private readonly eventBus: EventBusService,
    @Inject(LeadService) private readonly leadService: LeadService,
    @Inject(AccountMatchService) private readonly accountMatchService: AccountMatchService,
    @Inject(EnrichLeadUseCase) private readonly enrichLeadUseCase: EnrichLeadUseCase,
    @Inject(ScoreLeadUseCase) private readonly scoreLeadUseCase: ScoreLeadUseCase
  ) {
    this.queueRuntime.registerJob({
      jobName: "lead-enrichment",
      eventName: "LeadCaptured",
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

  private async handle(event: DomainEventEnvelope<"LeadCaptured">) {
    if (this.consumeFailure(event.payload.sourceFingerprint)) {
      throw new Error(`Simulated lead enrichment failure for ${event.payload.sourceFingerprint}`);
    }

    const lead = this.leadService.findById(event.payload.leadId);
    const matchResult = this.accountMatchService.findMatches(lead.companyName, lead.emailDomain ?? undefined);
    const matchedAccountId = matchResult.matched ? matchResult.candidates[0]?.accountId ?? null : null;

    this.leadService.applyWorkflowMatch(lead.id, {
      accountId: matchedAccountId,
      updatedAt: event.occurredAt
    });

    this.eventBus.publish("LeadMatched", {
      leadId: lead.id,
      sourceFingerprint: lead.sourceFingerprint,
      matched: matchResult.matched,
      accountId: matchedAccountId,
      confidence: matchResult.confidence,
      reason: matchResult.reason,
      candidateCount: matchResult.candidates.length
    });

    const enrichment = await this.enrichLeadUseCase.execute({
      companyName: lead.companyName,
      emailDomain: lead.emailDomain,
      sourceChannel: lead.sourceChannel,
      leadScore: lead.leadScore
    });
    const scoring = await this.scoreLeadUseCase.execute({
      sourceFingerprint: lead.sourceFingerprint,
      industry: enrichment.data.industry,
      companySize: enrichment.data.companySize,
      techSignals: enrichment.data.techSignals,
      leadScoreHint: Math.max(lead.leadScore, 55)
    });

    this.leadService.applyWorkflowScore(lead.id, {
      leadScore: scoring.score,
      updatedAt: new Date().toISOString()
    });

    this.eventBus.publish("LeadScored", {
      leadId: lead.id,
      sourceFingerprint: lead.sourceFingerprint,
      score: scoring.score,
      explanationFactors: scoring.explanationFactors,
      routeCandidate: scoring.routeCandidate,
      requiresManualReview: scoring.requiresManualReview,
      modelVersion: scoring.modelVersion,
      humanConfirmationStatus: scoring.humanConfirmationStatus,
      industry: enrichment.data.industry,
      companySize: enrichment.data.companySize,
      techSignals: enrichment.data.techSignals,
      matchedAccountId
    });
  }
}
