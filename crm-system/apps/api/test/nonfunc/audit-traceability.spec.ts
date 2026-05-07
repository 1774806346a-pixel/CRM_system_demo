import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { AppModule } from "../../src/app.module.js";
import { EventBusService } from "../../src/modules/events/event-bus.service.js";
import { WorkflowQueueService } from "../../src/modules/queues/queue-runtime.service.js";

describe("Nonfunctional audit traceability", () => {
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

  it("traces AI suggestion provenance and human draft diffs for a sampled lead", async () => {
    const leadResponse = await request(app.getHttpServer())
      .post("/leads")
      .send({
        firstName: "Trace",
        lastName: "Sample",
        email: "trace.sample@acme.example.com",
        companyName: "Acme Consulting",
        sourceChannel: "event",
        sourceCampaign: "audit-traceability",
        sourceFingerprint: "audit-traceability-sample"
      })
      .expect(201);

    await queueRuntime.awaitIdle();

    const leadId = leadResponse.body.lead.id;
    const scoredEvent = eventBus
      .listEvents()
      .find((event) => event.name === "LeadScored" && event.payload.leadId === leadId);

    expect(scoredEvent).toBeTruthy();
    expect(scoredEvent!.payload.modelVersion).toBeTruthy();
    expect(scoredEvent!.payload.explanationFactors.length).toBeGreaterThan(0);
    expect(["pending_confirmation", "confirmed", "overridden"]).toContain(
      scoredEvent!.payload.humanConfirmationStatus
    );

    const sequence = await request(app.getHttpServer())
      .post("/outreach/start")
      .send({
        leadId,
        assignedTo: "sdr_001"
      })
      .expect(201);

    const firstStepId = sequence.body.steps[0].id;
    const revision = await request(app.getHttpServer())
      .post(`/outreach/${firstStepId}/revisions`)
      .send({
        aiSuggestedContent: "AI suggested enterprise value message",
        finalSentContent: "Sales edited enterprise value message with customer context",
        editedBy: "sdr_001",
        reviewedBy: "manager_001",
        reviewedAt: "2026-05-06T10:00:00.000Z"
      })
      .expect(201);

    const history = await request(app.getHttpServer()).get(`/outreach/${firstStepId}/revisions`).expect(200);

    expect(revision.body.diffStatus).toBe("modified");
    expect(history.body[0]).toEqual(
      expect.objectContaining({
        outreachTaskId: firstStepId,
        editedBy: "sdr_001",
        reviewedBy: "manager_001",
        diffStatus: "modified"
      })
    );
  });

  it("keeps reproducible nonfunctional commands and failure log notes in docs", () => {
    expect(existsSync(resolve(process.cwd(), "../../docs/nonfunctional-acceptance.md"))).toBe(true);
  });
});
