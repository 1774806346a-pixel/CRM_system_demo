import { describe, expect, it } from "vitest";
import { MetricsRegistry } from "../src/modules/observability/metrics.js";
import { renderQueueDashboardHtml } from "../src/modules/queues/queue-dashboard.js";

describe("observability metrics registry", () => {
  it("renders Prometheus-style counters and gauges for local scraping", () => {
    const registry = new MetricsRegistry();

    registry.incrementCounter("ai_requests_total", { provider: "openai", outcome: "success" });
    registry.setGauge("queue_backlog", 3, { queue: "workflow" });

    const metrics = registry.renderPrometheus();

    expect(metrics).toContain('ai_requests_total{outcome="success",provider="openai"} 1');
    expect(metrics).toContain('queue_backlog{queue="workflow"} 3');
  });

  it("renders a local-only queue dashboard page from a runtime snapshot", () => {
    const html = renderQueueDashboardHtml({
      generatedAt: "2026-05-07T00:00:00.000Z",
      snapshot: {
        queuedCount: 2,
        inflightCount: 1,
        processedKeys: ["lead-enrichment:lead:test:captured:v1"],
        deadLetterCount: 0
      },
      deadLetters: []
    });

    expect(html).toContain("Workflow Queue Runtime");
    expect(html).toContain("Queued");
    expect(html).toContain("lead-enrichment:lead:test:captured:v1");
  });
});
