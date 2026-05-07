import { Body, Controller, Inject, Post } from "@nestjs/common";
import { RoutingService } from "./routing.service.js";

@Controller("routing")
export class RoutingController {
  constructor(@Inject(RoutingService) private readonly routingService: RoutingService) {}

  @Post("evaluate")
  evaluate(
    @Body()
    body: {
      region?: string;
      industry?: string;
      accountTier?: string;
      leadScore: number;
      manualOverrideOwnerId?: string;
      manualOverrideQueueName?: string;
      idempotencyKey?: string;
    }
  ) {
    return this.routingService.evaluate(body);
  }
}
