import { Controller, Get, Inject } from "@nestjs/common";
import { AiOrchestratorService } from "./ai-orchestrator.service.js";

@Controller("ai/debug")
export class AiDebugController {
  constructor(@Inject(AiOrchestratorService) private readonly aiOrchestrator: AiOrchestratorService) {}

  @Get("provenance")
  getProvenance() {
    return this.aiOrchestrator.getDebugLog();
  }
}
