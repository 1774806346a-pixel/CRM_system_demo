import "reflect-metadata";
import { AiEvidenceStore } from "../src/modules/ai/ai-evidence.store.js";
import { afterEach, describe, expect, it } from "vitest";
import { EnrichLeadUseCase } from "../src/modules/ai/use-cases/enrich-lead.usecase.js";
import { ScoreLeadUseCase } from "../src/modules/ai/use-cases/score-lead.usecase.js";

process.env.DATABASE_URL ??= "postgresql://crm:crm@localhost:5432/crm_dev?schema=public";

const fakeOrchestrator = {
  async runStructured() {
    return {
      fallback: false,
      data: {
        companySize: "enterprise",
        industry: "IT Services",
        techSignals: ["kubernetes", "snowflake"],
        modelVersion: "simulated-v1",
        humanConfirmationStatus: "pending_confirmation"
      },
      provenance: {
        provider: "deepseek",
        modelVersion: "simulated-v1",
        promptVersion: "lead-enrichment-v1",
        inputSummaryHash: "hash",
        confidence: 0.88,
        latencyMs: 5
      }
    };
  }
};

const storesToDispose: AiEvidenceStore[] = [];

afterEach(async () => {
  await Promise.all(storesToDispose.splice(0).map((store) => store.dispose()));
});

describe("Lead enrichment and scoring", () => {
  it("enriches and scores a strong lead into routing candidate", async () => {
    const writerStore = new AiEvidenceStore();
    storesToDispose.push(writerStore);
    const enrichLead = new EnrichLeadUseCase(fakeOrchestrator as never, writerStore);
    const scoreLead = new ScoreLeadUseCase(writerStore);

    const enrichment = await enrichLead.execute({
      companyName: "Acme Consulting",
      emailDomain: "acme.example.com",
      sourceChannel: "content"
    });
    const scoring = await scoreLead.execute({
      sourceFingerprint: "lead-fingerprint-001",
      industry: enrichment.data.industry,
      companySize: enrichment.data.companySize,
      techSignals: enrichment.data.techSignals,
      leadScoreHint: 55
    });
    const readerStore = new AiEvidenceStore();
    storesToDispose.push(readerStore);
    const enrichmentEvidence = await readerStore.latestByFingerprint("acme.example.com", "enrichment");
    const scoringEvidence = await readerStore.latestByFingerprint("lead-fingerprint-001", "scoring");

    expect(enrichment.fallback).toBe(false);
    expect(enrichLead.getHistory()).toHaveLength(1);
    expect(enrichLead.getHistory()[0].result.data.modelVersion).toBe("simulated-v1");
    expect(scoreLead.getScoringHistory()).toHaveLength(1);
    expect(enrichmentEvidence?.modelVersion).toBe("simulated-v1");
    expect(enrichmentEvidence?.provider).toBe("deepseek");
    expect(scoringEvidence?.modelVersion).toBe("scoring-rules-v1");
    expect(scoringEvidence?.provider).toBe("rules-engine");
    expect(scoring.score).toBeGreaterThanOrEqual(90);
    expect(scoring.routeCandidate).toBe("routing-candidate");
    expect(scoring.requiresManualReview).toBe(false);
  });

  it("routes low-confidence leads into manual review queue", async () => {
    const writerStore = new AiEvidenceStore();
    storesToDispose.push(writerStore);
    const scoreLead = new ScoreLeadUseCase(writerStore);

    const scoring = await scoreLead.execute({
      sourceFingerprint: "lead-fingerprint-low",
      industry: "Other",
      companySize: "small",
      techSignals: ["unknown-stack"],
      leadScoreHint: 20
    });
    const readerStore = new AiEvidenceStore();
    storesToDispose.push(readerStore);
    const persistedScoring = await readerStore.latestByFingerprint("lead-fingerprint-low", "scoring");

    expect(scoring.requiresManualReview).toBe(true);
    expect(scoring.routeCandidate).toBe("manual-review-queue");
    expect(scoreLead.getManualReviewQueue()).toHaveLength(1);
    expect(scoreLead.getScoringHistory()).toHaveLength(1);
    expect(persistedScoring?.humanConfirmationStatus).toBe("pending_confirmation");
  });
});
