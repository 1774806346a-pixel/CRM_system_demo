import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { SqlReviewService } from "../src/modules/sql-review/sql-review.service.js";

describe("SQL Review API", () => {
  let app: INestApplication;
  let sqlReviewService: SqlReviewService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    sqlReviewService = app.get(SqlReviewService);
  });

  afterEach(async () => {
    await app.close();
  });

  it("submits a SQL review request with required evidence", async () => {
    const response = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进数据治理项目",
        keyRoles: "IT Director, Procurement Manager",
        timeWindow: "2026-Q3",
        constraints: "预算审批中",
        latestInteractionSummary: "已完成首次需求确认"
      })
      .expect(201);

    expect(response.body.sqlReviewStatus).toBe("PENDING_REVIEW");
    expect(response.body.slaHours).toBe(24);
  });

  it("rejects submission when required evidence is missing", async () => {
    await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进数据治理项目"
      })
      .expect(400);
  });

  it("approves a pending SQL review", async () => {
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

    const approved = await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "APPROVED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(201);

    expect(approved.body.sqlReviewStatus).toBe("APPROVED");

    const eligibility = await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/opportunity-eligibility`)
      .send({})
      .expect(201);

    expect(eligibility.body.allowed).toBe(true);
  });

  it("requires rejection reason when rejecting a SQL review", async () => {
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
        status: "REJECTED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(400);

    const rejected = await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "REJECTED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager",
        rejectionReason: "INSUFFICIENT_INFORMATION"
      })
      .expect(201);

    expect(rejected.body.sqlReviewStatus).toBe("REJECTED");
    expect(rejected.body.rejectionReason).toBe("INSUFFICIENT_INFORMATION");
    expect(rejected.body.followUpTaskQueued).toBe(true);
    expect(rejected.body.salesQueueName).toBe("sales-rework-queue");
  });

  it("marks overdue status and blocks non-manager reviews", async () => {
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
        reviewerId: "sdr_001",
        reviewerRole: "SDR"
      })
      .expect(400);

    sqlReviewService.forceDeadlineForTest(submitted.body.id, "2020-01-01T00:00:00.000Z");

    const approved = await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "APPROVED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(201);

    expect(approved.body.slaStatus).toBe("OVERDUE");
  });

  it("allows rejected SQL records to be resubmitted and reviewed again", async () => {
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

    const rejected = await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "REJECTED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager",
        rejectionReason: "INSUFFICIENT_INFORMATION"
      })
      .expect(201);

    const resubmitted = await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/resubmit`)
      .send({
        needScenario: "客户计划推进数据治理项目（补充版）",
        keyRoles: "IT Director, Procurement Manager",
        timeWindow: "2026-Q4",
        constraints: "预算已重新评估",
        latestInteractionSummary: "补充了第二轮沟通记录"
      })
      .expect(201);

    expect(rejected.body.sqlReviewStatus).toBe("REJECTED");
    expect(resubmitted.body.sqlReviewStatus).toBe("PENDING_REVIEW");
    expect(resubmitted.body.rejectionReason).toBeFalsy();

    const reapproved = await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "APPROVED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(201);

    expect(reapproved.body.sqlReviewStatus).toBe("APPROVED");
  });
});
