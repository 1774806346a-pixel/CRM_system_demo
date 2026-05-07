import { describe, expect, it } from "vitest";
import {
  DriftMonitor,
  HumanReviewQueue,
  OfflineEvalRunner,
  PromptVersionRegistry
} from "../src/modules/ai-governance/index.js";

describe("AI governance prompt registry", () => {
  it("activates one prompt version at a time and records rollback provenance", () => {
    const registry = new PromptVersionRegistry();

    registry.register({
      promptKey: "lead-scoring",
      version: "lead-scoring-v1",
      body: "Score the lead using firmographic fit.",
      changelog: "Initial scoring prompt",
      createdBy: "revops@example.com"
    });
    registry.register({
      promptKey: "lead-scoring",
      version: "lead-scoring-v2",
      body: "Score the lead using firmographic fit and account intent.",
      changelog: "Add intent signals",
      createdBy: "revops@example.com",
      activate: true
    });

    const rollback = registry.rollback({
      promptKey: "lead-scoring",
      targetVersion: "lead-scoring-v1",
      requestedBy: "oncall@example.com",
      reason: "Offline eval regression"
    });

    expect(registry.getActive("lead-scoring")?.version).toBe("lead-scoring-v1");
    expect(registry.list("lead-scoring").filter((version) => version.status === "active")).toHaveLength(1);
    expect(rollback.fromVersion).toBe("lead-scoring-v2");
    expect(rollback.toVersion).toBe("lead-scoring-v1");
    expect(rollback.reason).toBe("Offline eval regression");
  });
});

describe("AI governance offline evaluations", () => {
  it("scores consistency and explanation usability against a fixed lead-quality dataset", () => {
    const runner = new OfflineEvalRunner();
    const report = runner.run({
      dataset: [
        {
          id: "enterprise-it-fit",
          input: { industry: "IT Services", companySize: "enterprise", techSignals: ["salesforce"] },
          expectedScore: { min: 85, max: 100 },
          requiredExplanationFactors: ["industry-fit", "enterprise-size", "tech-signal-present"]
        },
        {
          id: "small-low-fit",
          input: { industry: "Retail", companySize: "small", techSignals: [] },
          expectedScore: { min: 0, max: 55 },
          requiredExplanationFactors: []
        }
      ],
      scorer: (input) => {
        if (input.companySize === "enterprise") {
          return {
            score: 92,
            explanationFactors: ["industry-fit", "enterprise-size", "tech-signal-present"]
          };
        }

        return {
          score: 42,
          explanationFactors: ["low-fit-nurture"]
        };
      }
    });

    expect(report.totalCases).toBe(2);
    expect(report.consistencyPassRate).toBe(1);
    expect(report.explanationUsabilityPassRate).toBe(1);
    expect(report.caseResults.every((result) => result.passed)).toBe(true);
  });
});

describe("AI governance human review queue", () => {
  it("queues low-confidence results with SLA metadata and escalates overdue reviews", () => {
    const queue = new HumanReviewQueue({
      confidenceThreshold: 0.65,
      slaHours: 4,
      defaultOwner: "revops-review@example.com",
      escalationOwner: "ai-governance-oncall@example.com"
    });
    const createdAt = new Date("2026-05-07T00:00:00.000Z");

    const queued = queue.enqueueLowConfidence({
      sourceFingerprint: "lead-low-confidence",
      decisionKind: "scoring",
      confidence: 0.42,
      modelVersion: "scoring-rules-v1",
      promptVersion: "lead-scoring-v1",
      createdAt
    });

    expect(queued?.status).toBe("pending");
    expect(queued?.owner).toBe("revops-review@example.com");
    expect(queued?.dueAt.toISOString()).toBe("2026-05-07T04:00:00.000Z");

    const escalated = queue.escalateOverdue(new Date("2026-05-07T04:00:01.000Z"));

    expect(escalated).toHaveLength(1);
    expect(escalated[0]?.status).toBe("escalated");
    expect(escalated[0]?.escalationOwner).toBe("ai-governance-oncall@example.com");
  });

  it("does not queue results at or above the confidence threshold", () => {
    const queue = new HumanReviewQueue({ confidenceThreshold: 0.65, slaHours: 4 });

    const queued = queue.enqueueLowConfidence({
      sourceFingerprint: "lead-confident",
      decisionKind: "scoring",
      confidence: 0.81,
      modelVersion: "scoring-rules-v1",
      promptVersion: "lead-scoring-v1",
      createdAt: new Date("2026-05-07T00:00:00.000Z")
    });

    expect(queued).toBeNull();
    expect(queue.list()).toHaveLength(0);
  });
});

describe("AI governance drift monitor", () => {
  it("alerts when score distribution or eval quality crosses drift thresholds", () => {
    const monitor = new DriftMonitor({
      maxMeanScoreDelta: 8,
      maxConsistencyPassRateDrop: 0.1,
      maxExplanationUsabilityDrop: 0.1
    });

    const result = monitor.compare({
      baseline: {
        label: "lead-scoring-v1",
        meanScore: 73,
        consistencyPassRate: 0.95,
        explanationUsabilityPassRate: 0.9
      },
      candidate: {
        label: "lead-scoring-v2",
        meanScore: 61,
        consistencyPassRate: 0.82,
        explanationUsabilityPassRate: 0.77
      }
    });

    expect(result.alert).toBe(true);
    expect(result.reasons).toEqual(
      expect.arrayContaining([
        "mean_score_delta_exceeded",
        "consistency_pass_rate_drop_exceeded",
        "explanation_usability_drop_exceeded"
      ])
    );
  });
});
