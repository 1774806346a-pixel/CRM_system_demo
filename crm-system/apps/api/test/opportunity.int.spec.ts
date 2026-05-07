import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("Opportunity API", () => {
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

  it("only creates opportunities from approved SQL records", async () => {
    const submitted = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进数据治理项目",
        keyRoles: "IT Director",
        timeWindow: "2026-Q3",
        constraints: "预算审批中",
        latestInteractionSummary: "已完成首次需求确认"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post("/opportunities")
      .send({
        sqlId: submitted.body.id,
        name: "Blocked Opportunity",
        ownerId: "ae_001"
      })
      .expect(409);

    await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "APPROVED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(201);

    const created = await request(app.getHttpServer())
      .post("/opportunities")
      .send({
        sqlId: submitted.body.id,
        name: "Approved Opportunity",
        ownerId: "ae_001"
      })
      .expect(201);

    expect(created.body.opportunityStage).toBe("QUALIFIED");
  });

  it("enforces legal stage transitions and captures loss reason", async () => {
    const submitted = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进数据治理项目",
        keyRoles: "IT Director",
        timeWindow: "2026-Q3",
        constraints: "预算审批中",
        latestInteractionSummary: "已完成首次需求确认"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "APPROVED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(201);

    const created = await request(app.getHttpServer())
      .post("/opportunities")
      .send({
        sqlId: submitted.body.id,
        name: "Approved Opportunity",
        ownerId: "ae_001"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/opportunities/${created.body.id}/stage`)
      .send({
        nextStage: "NEGOTIATION",
        expectedVersion: 1
      })
      .expect(400);

    const lost = await request(app.getHttpServer())
      .post(`/opportunities/${created.body.id}/stage`)
      .send({
        nextStage: "LOST",
        reason: "budget-cut",
        expectedVersion: 1
      })
      .expect(201);

    expect(lost.body.lossReason).toBe("budget-cut");
    expect(lost.body.version).toBe(2);
  });

  it("rejects stale concurrent stage updates", async () => {
    const submitted = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进数据治理项目",
        keyRoles: "IT Director",
        timeWindow: "2026-Q3",
        constraints: "预算审批中",
        latestInteractionSummary: "已完成首次需求确认"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "APPROVED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(201);

    const created = await request(app.getHttpServer())
      .post("/opportunities")
      .send({
        sqlId: submitted.body.id,
        name: "Approved Opportunity",
        ownerId: "ae_001"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/opportunities/${created.body.id}/stage`)
      .send({
        nextStage: "DISCOVERY",
        expectedVersion: 1
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/opportunities/${created.body.id}/stage`)
      .send({
        nextStage: "PROPOSAL",
        expectedVersion: 1
      })
      .expect(409);
  });

  it("captures win reason when opportunity is won", async () => {
    const submitted = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进数据治理项目",
        keyRoles: "IT Director",
        timeWindow: "2026-Q3",
        constraints: "预算审批中",
        latestInteractionSummary: "已完成首次需求确认"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "APPROVED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(201);

    const created = await request(app.getHttpServer())
      .post("/opportunities")
      .send({
        sqlId: submitted.body.id,
        name: "Approved Opportunity",
        ownerId: "ae_001"
      })
      .expect(201);

    const discovery = await request(app.getHttpServer())
      .post(`/opportunities/${created.body.id}/stage`)
      .send({
        nextStage: "DISCOVERY",
        expectedVersion: 1
      })
      .expect(201);

    const proposal = await request(app.getHttpServer())
      .post(`/opportunities/${created.body.id}/stage`)
      .send({
        nextStage: "PROPOSAL",
        expectedVersion: discovery.body.version
      })
      .expect(201);

    const negotiation = await request(app.getHttpServer())
      .post(`/opportunities/${created.body.id}/stage`)
      .send({
        nextStage: "NEGOTIATION",
        expectedVersion: proposal.body.version
      })
      .expect(201);

    const won = await request(app.getHttpServer())
      .post(`/opportunities/${created.body.id}/stage`)
      .send({
        nextStage: "WON",
        reason: "signed-contract",
        expectedVersion: negotiation.body.version
      })
      .expect(201);

    expect(won.body.winReason).toBe("signed-contract");
  });
});
