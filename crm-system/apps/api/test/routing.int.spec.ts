import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("Routing API", () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it("matches the highest-priority routing rule", async () => {
    const response = await request(app.getHttpServer())
      .post("/routing/evaluate")
      .send({
        region: "CN-East",
        industry: "IT Services",
        accountTier: "A",
        leadScore: 85
      })
      .expect(201);

    expect(response.body.ruleId).toBe("rule-region-industry-tier");
    expect(response.body.ownerId).toBe("ae_east_001");
    expect(response.body.queueName).toBe("ae-east-enterprise");
  });

  it("falls back when no rule matches", async () => {
    const response = await request(app.getHttpServer())
      .post("/routing/evaluate")
      .send({
        region: "US-West",
        industry: "Other",
        accountTier: "C",
        leadScore: 20
      })
      .expect(201);

    expect(response.body.ruleId).toBe("default-fallback");
    expect(response.body.queueName).toBe("manual-review-queue");
    expect(response.body.reason).toBe("manual-review-required");
  });

  it("uses manual override above automatic rules", async () => {
    const response = await request(app.getHttpServer())
      .post("/routing/evaluate")
      .send({
        region: "CN-East",
        industry: "IT Services",
        accountTier: "A",
        leadScore: 85,
        manualOverrideOwnerId: "manager_override",
        manualOverrideQueueName: "manual-queue"
      })
      .expect(201);

    expect(response.body.ruleId).toBe("manual-override");
    expect(response.body.ownerId).toBe("manager_override");
  });

  it("returns the same decision for the same idempotency key", async () => {
    const payload = {
      region: "CN-East",
      industry: "IT Services",
      accountTier: "A",
      leadScore: 85,
      idempotencyKey: "routing-key-001"
    };

    const first = await request(app.getHttpServer()).post("/routing/evaluate").send(payload).expect(201);
    const second = await request(app.getHttpServer()).post("/routing/evaluate").send(payload).expect(201);

    expect(first.body.idempotencyKey).toBe(second.body.idempotencyKey);
    expect(first.body.ruleId).toBe(second.body.ruleId);
  });

  it("prefers the more specific rule when priority is tied", async () => {
    const response = await request(app.getHttpServer())
      .post("/routing/evaluate")
      .send({
        region: "CN-East",
        industry: "IT Services",
        accountTier: "B",
        leadScore: 65
      })
      .expect(201);

    expect(response.body.ruleId).toBe("rule-same-priority-more-specific");
    expect(response.body.ownerId).toBe("sdr_002");
  });
});
