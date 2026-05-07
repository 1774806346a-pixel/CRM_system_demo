import { Controller, Get, Header, Inject } from "@nestjs/common";
import { WorkflowQueueService } from "../queues/queue-runtime.service.js";
import { MetricsRegistry } from "./metrics.js";

@Controller("observability")
export class ObservabilityController {
  constructor(
    @Inject(MetricsRegistry) private readonly metrics: MetricsRegistry,
    @Inject(WorkflowQueueService) private readonly queueRuntime: WorkflowQueueService
  ) {}

  @Get("metrics")
  @Header("Content-Type", "text/plain; version=0.0.4")
  getMetrics() {
    this.updateQueueGauges();
    return this.metrics.renderPrometheus();
  }

  @Get("dashboard")
  getDashboard() {
    const snapshot = this.queueRuntime.getSnapshot();
    this.updateQueueGauges(snapshot);
    const summary = this.metrics.getDashboardSummary();

    return {
      generatedAt: new Date().toISOString(),
      reliability: summary.reliability,
      latency: summary.latency,
      queue: {
        backlog: snapshot.queuedCount,
        inflight: snapshot.inflightCount,
        deadLetters: snapshot.deadLetterCount
      },
      localEndpoints: {
        metrics: "http://localhost:3000/observability/metrics",
        dashboard: "http://localhost:3000/observability/dashboard",
        queueRuntime: "http://localhost:3010/"
      }
    };
  }

  @Get("queues")
  getQueues() {
    const snapshot = this.queueRuntime.getSnapshot();
    this.updateQueueGauges(snapshot);

    return {
      generatedAt: new Date().toISOString(),
      snapshot,
      deadLetters: this.queueRuntime.listDeadLetters()
    };
  }

  private updateQueueGauges(snapshot = this.queueRuntime.getSnapshot()) {
    this.metrics.setGauge("queue_backlog", snapshot.queuedCount, { queue: "workflow" });
    this.metrics.setGauge("queue_inflight", snapshot.inflightCount, { queue: "workflow" });
    this.metrics.setGauge("queue_dead_letters", snapshot.deadLetterCount, { queue: "workflow" });
  }
}
