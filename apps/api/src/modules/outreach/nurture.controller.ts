import { Body, Controller, Get, Inject, Param, Post } from "@nestjs/common";
import { NurtureOrchestratorService } from "./nurture-orchestrator.service.js";

@Controller("nurture")
export class NurtureController {
  constructor(@Inject(NurtureOrchestratorService) private readonly nurtureOrchestrator: NurtureOrchestratorService) {}

  @Get(":sequenceId")
  get(@Param("sequenceId") sequenceId: string) {
    return this.nurtureOrchestrator.getSequence(sequenceId);
  }

  @Post(":sequenceId/pause")
  pause(@Param("sequenceId") sequenceId: string) {
    return this.nurtureOrchestrator.pauseSequence(sequenceId);
  }

  @Post(":sequenceId/resume")
  resume(@Param("sequenceId") sequenceId: string) {
    return this.nurtureOrchestrator.resumeSequence(sequenceId);
  }

  @Post(":sequenceId/reschedule")
  reschedule(@Param("sequenceId") sequenceId: string, @Body() body: { stepId: string; dueAt: string }) {
    return this.nurtureOrchestrator.rescheduleStep(sequenceId, body.stepId, body.dueAt);
  }

  @Post(":sequenceId/manual-step")
  manualStep(@Param("sequenceId") sequenceId: string, @Body() body: { content: string; dueAt: string }) {
    return this.nurtureOrchestrator.insertManualStep(sequenceId, body.content, body.dueAt);
  }
}
