import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { WorkflowQueueService } from "../src/modules/queues/queue-runtime.service.js";

describe("Observability baseline", () => {
  let app: INestApplication;
  let queueRuntime: WorkflowQueueService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    queueRuntime = app.get(WorkflowQueueService);
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it("echoes request trace IDs and exposes request latency/error metrics", async () => {
    await request(app.getHttpServer())
      .get("/health")
      .set("x-request-id", "req-observability-001")
      .expect("x-request-id", "req-observability-001")
      .expect(200);

    const response = await request(app.getHttpServer()).get("/observability/metrics").expect(200);

    expect(response.text).toContain("http_requests_total");
    expect(response.text).toContain("http_request_latency_ms_count");
    expect(response.text).toContain('route="/health"');
  });

  it("records AI, connector, and queue metrics from the local workflow", async () => {
    await request(app.getHttpServer())
      .post("/integrations/webhooks/hubspot/leads")
      .set("x-hubspot-signature-v3", "local-signature")
      .send({
        objectId: "obs-hubspot-001",
        properties: {
          firstname: "Mei",
          lastname: "Chen",
          email: "mei.chen@acme.example.com",
          company: "Acme Consulting",
          hs_analytics_source: "content",
          utm_campaign: "observability"
        }
      })
      .expect(201);

    await queueRuntime.awaitIdle();

    const metrics = await request(app.getHttpServer()).get("/observability/metrics").expect(200);
    const dashboard = await request(app.getHttpServer()).get("/observability/dashboard").expect(200);

    expect(metrics.text).toContain("ai_requests_total");
    expect(metrics.text).toContain("queue_jobs_completed_total");
    expect(metrics.text).toContain("external_connector_requests_total");
    expect(dashboard.body.queue.backlog).toBe(0);
    expect(dashboard.body.reliability.errorRate).toBeGreaterThanOrEqual(0);
    expect(dashboard.body.latency.p95Ms).toBeGreaterThanOrEqual(0);
  });
});
