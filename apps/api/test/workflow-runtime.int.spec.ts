import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { EventBusService } from "../src/modules/events/event-bus.service.js";
import { LeadService } from "../src/modules/lead/lead.service.js";
import { WorkflowQueueService } from "../src/modules/queues/queue-runtime.service.js";
import { LeadEnrichmentJob } from "../src/modules/queues/jobs/lead-enrichment.job.js";
import { RoutingJob } from "../src/modules/queues/jobs/routing.job.js";

describe("Workflow runtime", () => {
  let app: INestApplication;
  let eventBus: EventBusService;
  let queueRuntime: WorkflowQueueService;
  let leadService: LeadService;
  let leadEnrichmentJob: LeadEnrichmentJob;
  let routingJob: RoutingJob;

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
    leadService = app.get(LeadService);
    leadEnrichmentJob = app.get(LeadEnrichmentJob);
    routingJob = app.get(RoutingJob);
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it("publishes and consumes the lead workflow chain after lead creation", async () => {
    const response = await request(app.getHttpServer())
      .post("/leads")
      .send({
        firstName: "Lin",
        lastName: "Qiao",
        email: "lin.qiao@acme.example.com",
        companyName: "Acme Consulting",
        sourceChannel: "content",
        sourceCampaign: "runtime-e2e",
        sourceFingerprint: "workflow-runtime-main"
      })
      .expect(201);

    await queueRuntime.awaitIdle();

    const lead = leadService.findById(response.body.lead.id);
    const publishedNames = eventBus.listEvents().map((event) => event.name);

    expect(publishedNames).toEqual(
      expect.arrayContaining(["LeadCaptured", "LeadMatched", "LeadScored", "Routed"])
    );
    expect(lead.accountId).toBe("acct_acme_global");
    expect(lead.leadScore).toBeGreaterThanOrEqual(70);
    expect(lead.leadStatus).toBe("ROUTED");
    expect(lead.ownerId).toBe("sdr_001");
    expect(queueRuntime.listDeadLetters()).toHaveLength(0);
  });

  it("keeps duplicate LeadCaptured publications idempotent for consumers", async () => {
    const payload = {
      firstName: "Li",
      lastName: "Shen",
      email: "li.shen@acme.example.com",
      companyName: "Acme Consulting",
      sourceChannel: "content",
      sourceCampaign: "runtime-dedupe",
      sourceFingerprint: "workflow-runtime-dedupe"
    };

    const first = await request(app.getHttpServer()).post("/leads").send(payload).expect(201);
    const second = await request(app.getHttpServer()).post("/leads").send(payload).expect(201);

    await queueRuntime.awaitIdle();

    const leadId = first.body.lead.id;
    const leadCapturedEvents = eventBus
      .listEvents()
      .filter((event) => event.name === "LeadCaptured" && event.payload.leadId === leadId);
    const leadMatchedEvents = eventBus
      .listEvents()
      .filter((event) => event.name === "LeadMatched" && event.payload.leadId === leadId);
    const leadScoredEvents = eventBus
      .listEvents()
      .filter((event) => event.name === "LeadScored" && event.payload.leadId === leadId);
    const routedEvents = eventBus
      .listEvents()
      .filter((event) => event.name === "Routed" && event.payload.leadId === leadId);
    const snapshot = queueRuntime.getSnapshot();

    expect(second.body.duplicate).toBe(true);
    expect(leadCapturedEvents).toHaveLength(2);
    expect(leadMatchedEvents).toHaveLength(1);
    expect(leadScoredEvents).toHaveLength(1);
    expect(routedEvents).toHaveLength(1);
    expect(snapshot.processedKeys).toEqual(
      expect.arrayContaining([
        `lead-enrichment:lead:${leadId}:captured:v1`,
        `routing:lead:${leadId}:scored:v1`
      ])
    );
  });

  it("retries transient failures and supports replaying dead letters", async () => {
    leadEnrichmentJob.failNextForFingerprint("workflow-runtime-retry", 1);
    routingJob.failNextForFingerprint("workflow-runtime-replay", 3);

    const retryResponse = await request(app.getHttpServer())
      .post("/leads")
      .send({
        firstName: "Retry",
        email: "retry@acme.example.com",
        companyName: "Acme Consulting",
        sourceChannel: "content",
        sourceCampaign: "runtime-retry",
        sourceFingerprint: "workflow-runtime-retry"
      })
      .expect(201);

    const replayResponse = await request(app.getHttpServer())
      .post("/leads")
      .send({
        firstName: "Replay",
        email: "replay@acme.example.com",
        companyName: "Acme Consulting",
        sourceChannel: "content",
        sourceCampaign: "runtime-replay",
        sourceFingerprint: "workflow-runtime-replay"
      })
      .expect(201);

    await queueRuntime.awaitIdle();

    const firstDeadLetter = queueRuntime.listDeadLetters()[0];
    const retryLead = leadService.findById(retryResponse.body.lead.id);

    expect(retryLead.leadStatus).toBe("ROUTED");
    expect(queueRuntime.getAttemptsForKey(`lead-enrichment:lead:${retryLead.id}:captured:v1`)).toBe(2);
    expect(firstDeadLetter?.jobName).toBe("routing");
    expect(firstDeadLetter?.event.name).toBe("LeadScored");

    routingJob.clearFailures("workflow-runtime-replay");

    const replayed = await queueRuntime.replayDeadLetter(firstDeadLetter!.deadLetterId);

    await queueRuntime.awaitIdle();

    const replayLead = leadService.findById(replayResponse.body.lead.id);
    const routedEvents = eventBus
      .listEvents()
      .filter((event) => event.name === "Routed" && event.payload.leadId === replayLead.id);

    expect(replayed).toBe(true);
    expect(queueRuntime.listDeadLetters()).toHaveLength(0);
    expect(replayLead.leadStatus).toBe("ROUTED");
    expect(routedEvents).toHaveLength(1);
  });

  it("builds versioned SQLConverted events with a stable idempotency key", () => {
    const event = eventBus.publish("SQLConverted", {
      sqlId: "sql_runtime_001",
      sourceLeadId: "lead_runtime_001",
      sourceFingerprint: "workflow-runtime-sql",
      approvalStatus: "APPROVED",
      timeWindow: "2026-Q3",
      reviewedAt: "2026-05-06T12:00:00.000Z"
    });

    expect(event.name).toBe("SQLConverted");
    expect(event.schemaVersion).toBe(1);
    expect(event.idempotencyKey).toBe("sql:sql_runtime_001:converted:v1");
  });
});
