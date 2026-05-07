import { Module } from "@nestjs/common";
import { EventBusService } from "../events/event-bus.service.js";
import { WorkflowQueueService } from "./queue-runtime.service.js";

@Module({
  providers: [EventBusService, WorkflowQueueService],
  exports: [EventBusService, WorkflowQueueService]
})
export class QueueModule {}
