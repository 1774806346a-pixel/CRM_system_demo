import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../../src/app.module.js";
import { EventBusService } from "../../src/modules/events/event-bus.service.js";
import { WorkflowQueueService } from "../../src/modules/queues/queue-runtime.service.js";

const LEAD_CORE_LINK_P95_MS = 120_000;
const LEAD_CORE_LINK_P99_MS = 300_000;
const ROUTING_P95_MS = 30_000;

function percentile(values: number[], percentileRank: number) {
  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.max(0, Math.ceil((percentileRank / 100) * sorted.length) - 1);
  return sorted[index] ?? 0;
}

describe("Nonfunctional SLA: lead core link and routing latency", () => {
  let app: INestApplication;
  let eventBus: EventBusService;
  let queueRuntime: WorkflowQueueService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true
      })
    );
    await app.init();

    eventBus = app.get(EventBusService);
    queueRuntime = app.get(WorkflowQueueService);
  });

  afterEach(async () => {
    await app.close();
  });

  it("keeps the lead core link within P95 <= 120s and P99 <= 300s", async () => {
    const sampleSize = 20;
    const coreLinkDurations: number[] = [];
    const routingDurations: number[] = [];

    for (let index = 0; index < sampleSize; index += 1) {
      const startedAt = Date.now();
      const response = await request(app.getHttpServer())
        .post("/leads")
        .send({
          firstName: `Sla${index}`,
          lastName: "Probe",
          email: `sla.probe.${index}@acme.example.com`,
          companyName: "Acme Consulting",
          sourceChannel: "content",
          sourceCampaign: "nonfunctional-sla",
          sourceFingerprint: `nonfunctional-sla-${index}`
        })
        .expect(201);

      await queueRuntime.awaitIdle();
      coreLinkDurations.push(Date.now() - startedAt);

      const leadId = response.body.lead.id;
      const leadCaptured = eventBus
        .listEvents()
        .find((event) => event.name === "LeadCaptured" && event.payload.leadId === leadId);
      const routed = eventBus
        .listEvents()
        .find((event) => event.name === "Routed" && event.payload.leadId === leadId);

      expect(leadCaptured).toBeTruthy();
      expect(routed).toBeTruthy();
      routingDurations.push(Date.parse(routed!.occurredAt) - Date.parse(leadCaptured!.occurredAt));
    }

    expect(percentile(coreLinkDurations, 95)).toBeLessThanOrEqual(LEAD_CORE_LINK_P95_MS);
    expect(percentile(coreLinkDurations, 99)).toBeLessThanOrEqual(LEAD_CORE_LINK_P99_MS);
    expect(percentile(routingDurations, 95)).toBeLessThanOrEqual(ROUTING_P95_MS);
    expect(queueRuntime.listDeadLetters()).toHaveLength(0);
  });
});
