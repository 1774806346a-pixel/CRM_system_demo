import { Global, MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { QueueModule } from "../queues/queue.module.js";
import { MetricsRegistry, defaultMetricsRegistry } from "./metrics.js";
import { StructuredLogger } from "./logger.js";
import { ObservabilityController } from "./observability.controller.js";
import { ObservabilityMiddleware } from "./observability.middleware.js";

@Global()
@Module({
  imports: [QueueModule],
  controllers: [ObservabilityController],
  providers: [
    {
      provide: MetricsRegistry,
      useValue: defaultMetricsRegistry
    },
    StructuredLogger,
    ObservabilityMiddleware
  ],
  exports: [MetricsRegistry, StructuredLogger]
})
export class ObservabilityModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ObservabilityMiddleware).forRoutes("*");
  }
}
