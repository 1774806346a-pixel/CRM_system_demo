import { Module } from "@nestjs/common";
import { DriftMonitor } from "./drift-monitor.js";
import { HumanReviewQueue } from "./human-review-queue.js";
import { OfflineEvalRunner } from "./offline-eval-runner.js";
import { PromptVersionRegistry } from "./prompt-version-registry.js";

@Module({
  providers: [
    PromptVersionRegistry,
    OfflineEvalRunner,
    {
      provide: HumanReviewQueue,
      useFactory: () =>
        new HumanReviewQueue({
          confidenceThreshold: 0.65,
          slaHours: 4,
          defaultOwner: "revops-review@example.com",
          escalationOwner: "ai-governance-oncall@example.com"
        })
    },
    {
      provide: DriftMonitor,
      useFactory: () =>
        new DriftMonitor({
          maxMeanScoreDelta: 8,
          maxConsistencyPassRateDrop: 0.1,
          maxExplanationUsabilityDrop: 0.1
        })
    }
  ],
  exports: [PromptVersionRegistry, OfflineEvalRunner, HumanReviewQueue, DriftMonitor]
})
export class AiGovernanceModule {}
