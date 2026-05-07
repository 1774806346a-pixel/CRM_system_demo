import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("IAM and Audit API", () => {
  let app: INestApplication;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(async () => {
    originalEnv = { ...process.env };
    process.env.NODE_ENV = "development";
    process.env.JWT_ACCESS_SECRET = "test-access-secret";
    process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
    process.env.JWT_ACCESS_TTL = "5m";
    process.env.JWT_REFRESH_TTL = "1h";
    process.env.IAM_ENFORCED = "true";

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
    process.env = originalEnv;
  });

  async function login(email: string, password: string) {
    const response = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password })
      .expect(201);

    return response.body.accessToken as string;
  }

  it("enforces role permissions and self or team lead access", async () => {
    const aeToken = await login("ae@crm.local", "aepass123");
    const managerToken = await login("manager@crm.local", "managerpass123");
    const revopsToken = await login("ops@crm.local", "opsdemo123");

    await request(app.getHttpServer())
      .post("/leads")
      .set("Authorization", `Bearer ${aeToken}`)
      .send({
        firstName: "New",
        companyName: "Acme Consulting",
        sourceFingerprint: "lead-ae-forbidden"
      })
      .expect(403);

    await request(app.getHttpServer())
      .get("/leads/lead_dev_001")
      .set("Authorization", `Bearer ${aeToken}`)
      .expect(403);

    const teamLead = await request(app.getHttpServer())
      .get("/leads/lead_dev_001")
      .set("Authorization", `Bearer ${managerToken}`)
      .expect(200);

    expect(teamLead.body.id).toBe("lead_dev_001");

    await request(app.getHttpServer())
      .get("/leads/lead_ext_001")
      .set("Authorization", `Bearer ${managerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get("/leads/lead_ext_001")
      .set("Authorization", `Bearer ${revopsToken}`)
      .expect(200);
  });

  it("enforces team scoped account reads and opportunity ownership writes", async () => {
    const aeToken = await login("ae@crm.local", "aepass123");
    const managerToken = await login("manager@crm.local", "managerpass123");

    await request(app.getHttpServer())
      .get("/accounts/acct_dev_001/360")
      .set("Authorization", `Bearer ${aeToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get("/accounts/acct_dev_001/360")
      .set("Authorization", `Bearer ${managerToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get("/accounts/acct_ext_001/360")
      .set("Authorization", `Bearer ${managerToken}`)
      .expect(403);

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

    await request(app.getHttpServer())
      .post("/opportunities")
      .set("Authorization", `Bearer ${aeToken}`)
      .send({
        sqlId: submitted.body.id,
        name: "Cross Owner Opportunity",
        ownerId: "user_mgr_001"
      })
      .expect(403);

    const created = await request(app.getHttpServer())
      .post("/opportunities")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        sqlId: submitted.body.id,
        name: "Team Owned Opportunity",
        ownerId: "user_ae_001"
      })
      .expect(201);

    expect(created.body.ownerId).toBe("user_ae_001");
  });

  it("writes audit logs with actor, requestId, and before or after state", async () => {
    const revopsToken = await login("ops@crm.local", "opsdemo123");
    const aeToken = await login("ae@crm.local", "aepass123");

    const createLeadResponse = await request(app.getHttpServer())
      .post("/leads")
      .set("Authorization", `Bearer ${revopsToken}`)
      .set("X-Request-Id", "req-lead-create-001")
      .send({
        firstName: "Audit",
        lastName: "Lead",
        companyName: "Northwind",
        sourceFingerprint: "lead-audit-001"
      })
      .expect(201);

    const submitted = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进线索转商机",
        keyRoles: "VP Sales",
        timeWindow: "2026-Q4",
        constraints: "需本周内响应",
        latestInteractionSummary: "销售已完成二次沟通"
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

    const createdOpportunity = await request(app.getHttpServer())
      .post("/opportunities")
      .set("Authorization", `Bearer ${revopsToken}`)
      .send({
        sqlId: submitted.body.id,
        name: "Audit Opportunity",
        ownerId: "user_ae_001"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/opportunities/${createdOpportunity.body.id}/stage`)
      .set("Authorization", `Bearer ${aeToken}`)
      .set("X-Request-Id", "req-opp-stage-001")
      .send({
        nextStage: "DISCOVERY",
        expectedVersion: 1
      })
      .expect(201);

    const leadAuditLogs = await request(app.getHttpServer())
      .get("/audit/logs")
      .set("Authorization", `Bearer ${revopsToken}`)
      .query({ requestId: "req-lead-create-001" })
      .expect(200);

    expect(leadAuditLogs.body).toHaveLength(1);
    expect(leadAuditLogs.body[0]).toMatchObject({
      actor: {
        id: "user_revops_001",
        role: "RevOps"
      },
      action: "lead.create",
      resource: {
        type: "lead",
        id: createLeadResponse.body.lead.id
      },
      requestId: "req-lead-create-001"
    });
    expect(leadAuditLogs.body[0].before).toBeNull();
    expect(leadAuditLogs.body[0].after.id).toBe(createLeadResponse.body.lead.id);

    const oppAuditLogs = await request(app.getHttpServer())
      .get("/audit/logs")
      .set("Authorization", `Bearer ${revopsToken}`)
      .query({ requestId: "req-opp-stage-001" })
      .expect(200);

    expect(oppAuditLogs.body).toHaveLength(1);
    expect(oppAuditLogs.body[0].actor.id).toBe("user_ae_001");
    expect(oppAuditLogs.body[0].action).toBe("opportunity.update-stage");
    expect(oppAuditLogs.body[0].before.opportunityStage).toBe("QUALIFIED");
    expect(oppAuditLogs.body[0].after.opportunityStage).toBe("DISCOVERY");
  });
});
