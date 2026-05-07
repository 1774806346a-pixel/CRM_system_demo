import { Body, Controller, Get, Inject, Param, Post } from "@nestjs/common";
import { DiffTrackerService } from "./diff-tracker.service.js";
import { NurtureOrchestratorService } from "./nurture-orchestrator.service.js";

@Controller("outreach")
export class OutreachController {
  constructor(
    @Inject(NurtureOrchestratorService) private readonly nurtureOrchestrator: NurtureOrchestratorService,
    @Inject(DiffTrackerService) private readonly diffTrackerService: DiffTrackerService
  ) {}

  @Post("start")
  start(@Body() body: { leadId?: string; sqlId?: string; assignedTo: string }) {
    return this.nurtureOrchestrator.startSequence(body);
  }

  @Post(":sequenceId/result")
  result(
    @Param("sequenceId") sequenceId: string,
    @Body() body: { stepId: string; result: "sent" | "opened" | "replied" | "booked" }
  ) {
    return this.nurtureOrchestrator.recordDeliveryResult(sequenceId, body.stepId, body.result);
  }

  @Post(":outreachTaskId/revisions")
  recordRevision(
    @Param("outreachTaskId") outreachTaskId: string,
    @Body()
    body: {
      aiSuggestedContent: string;
      finalSentContent: string;
      editedBy: string;
      reviewedBy?: string;
      reviewedAt?: string;
    }
  ) {
    return this.diffTrackerService.recordRevision({
      outreachTaskId,
      ...body
    });
  }

  @Get(":outreachTaskId/revisions")
  getRevisionHistory(@Param("outreachTaskId") outreachTaskId: string) {
    return this.diffTrackerService.getHistory(outreachTaskId);
  }
}
