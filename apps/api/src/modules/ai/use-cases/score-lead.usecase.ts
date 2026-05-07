import { Inject, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { AiEvidenceStore } from "../ai-evidence.store.js";
import type { LeadScoringResult } from "../schemas/scoring.schema.js";

@Injectable()
export class ScoreLeadUseCase {
  private readonly reviewQueue: Array<{ fingerprint: string; score: number }> = [];
  private readonly scoringHistory: Array<{ fingerprint: string; result: LeadScoringResult }> = [];

  constructor(@Inject(AiEvidenceStore) private readonly aiEvidenceStore: AiEvidenceStore) {}

  async execute(input: {
    sourceFingerprint: string;
    industry: string;
    companySize: "small" | "mid" | "enterprise";
    techSignals: string[];
    leadScoreHint?: number;
  }): Promise<LeadScoringResult> {
    const explanationFactors: string[] = [];
    let score = input.leadScoreHint ?? 40;

    if (input.industry === "IT Services") {
      score += 20;
      explanationFactors.push("industry-fit");
    }
    if (input.companySize === "enterprise") {
      score += 20;
      explanationFactors.push("enterprise-size");
    }
    if (input.techSignals.length > 0 && input.techSignals[0] !== "unknown-stack") {
      score += 10;
      explanationFactors.push("tech-signal-present");
    }

    const requiresManualReview = score < 60;
    if (requiresManualReview) {
      this.reviewQueue.push({
        fingerprint: input.sourceFingerprint,
        score
      });
    }

    const result: LeadScoringResult = {
      score: Math.min(100, score),
      explanationFactors,
      routeCandidate: requiresManualReview ? "manual-review-queue" : "routing-candidate",
      modelVersion: "scoring-rules-v1",
      humanConfirmationStatus: requiresManualReview ? "pending_confirmation" : "confirmed",
      requiresManualReview
    };

    this.scoringHistory.push({
      fingerprint: input.sourceFingerprint,
      result
    });

    await this.aiEvidenceStore.write({
      id: randomUUID(),
      sourceFingerprint: input.sourceFingerprint,
      kind: "scoring",
      payload: result,
      provider: "rules-engine",
      modelVersion: result.modelVersion,
      promptVersion: "not-applicable",
      humanConfirmationStatus: result.humanConfirmationStatus,
      createdAt: new Date().toISOString()
    });

    return result;
  }

  getManualReviewQueue() {
    return this.reviewQueue;
  }

  getScoringHistory() {
    return this.scoringHistory;
  }
}
