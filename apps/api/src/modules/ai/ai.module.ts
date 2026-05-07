import { Module } from "@nestjs/common";
import { AiDebugController } from "./ai.debug.controller.js";
import { AiEvidenceStore } from "./ai-evidence.store.js";
import { AiOrchestratorService } from "./ai-orchestrator.service.js";
import { AiPrismaService } from "./ai-prisma.service.js";
import { OpenAIProvider } from "./providers/openai-provider.js";
import { EnrichLeadUseCase } from "./use-cases/enrich-lead.usecase.js";
import { ScoreLeadUseCase } from "./use-cases/score-lead.usecase.js";
import { AiGovernanceModule } from "../ai-governance/ai-governance.module.js";
import { ObservabilityModule } from "../observability/observability.module.js";

@Module({
  imports: [ObservabilityModule, AiGovernanceModule],
  controllers: [AiDebugController],
  providers: [
    AiPrismaService,
    AiEvidenceStore,
    AiOrchestratorService,
    EnrichLeadUseCase,
    ScoreLeadUseCase,
    OpenAIProvider,
    {
      provide: "LLM_PROVIDER",
      useExisting: OpenAIProvider
    }
  ],
  exports: [AiEvidenceStore, AiOrchestratorService, EnrichLeadUseCase, ScoreLeadUseCase, "LLM_PROVIDER"]
})
export class AiModule {}
