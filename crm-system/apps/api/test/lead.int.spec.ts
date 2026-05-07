import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { LeadIntakeWorkflowService } from "../src/modules/lead/lead-intake-workflow.service.js";

describe("Lead API", () => {
  let app: INestApplication;
  let leadIntakeWorkflow: LeadIntakeWorkflowService;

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
    leadIntakeWorkflow = app.get(LeadIntakeWorkflowService);
  });

  afterEach(async () => {
    await app.close();
  });

  it("creates and returns a normalized lead", async () => {
    const createResponse = await request(app.getHttpServer())
      .post("/leads")
      .send({
        firstName: " Li ",
        lastName: " Wei ",
        email: "  LI.WEI@ACME.COM ",
        phone: "138-0000-0000",
        companyName: "  Acme Consulting  ",
        sourceChannel: " Content ",
        sourceCampaign: " Whitepaper-Q2 ",
        sourceFingerprint: "lead-fp-001"
      })
      .expect(201);

    expect(createResponse.body.duplicate).toBe(false);
    expect(createResponse.body.intakeEvent.type).toBe("LeadCaptured");
    expect(createResponse.body.asyncEnrichmentQueued).toBe(true);
    expect(createResponse.body.lead.email).toBe("li.wei@acme.com");
    expect(createResponse.body.lead.phone).toBe("13800000000");
    expect(createResponse.body.lead.companyName).toBe("Acme Consulting");
    expect(createResponse.body.lead.sourceChannel).toBe("content");

    const readResponse = await request(app.getHttpServer())
      .get(`/leads/${createResponse.body.lead.id}`)
      .expect(200);

    expect(readResponse.body.id).toBe(createResponse.body.lead.id);
    expect(readResponse.body.sourceCampaign).toBe("whitepaper-q2");

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(leadIntakeWorkflow.findEnrichmentDispatch(createResponse.body.lead.id)?.status).toBe("queued");
  });

  it("deduplicates leads by source fingerprint within the time window", async () => {
    const payload = {
      firstName: "Li",
      companyName: "Acme Consulting",
      sourceFingerprint: "lead-fp-duplicate"
    };

    const firstResponse = await request(app.getHttpServer())
      .post("/leads")
      .send(payload)
      .expect(201);

    const secondResponse = await request(app.getHttpServer())
      .post("/leads")
      .send(payload)
      .expect(201);

    expect(firstResponse.body.lead.id).toBe(secondResponse.body.lead.id);
    expect(secondResponse.body.duplicate).toBe(true);
  });

  it("rejects dirty input missing minimum required lead fields", async () => {
    await request(app.getHttpServer())
      .post("/leads")
      .send({
        firstName: "Only Name"
      })
      .expect(400);
  });
});
