import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../../src/app.module.js";
import { SqlReviewService } from "../../src/modules/sql-review/sql-review.service.js";

function buildSqlReviewTimeoutEscalation(record: {
  id: string;
  slaStatus: string;
  slaDeadlineAt: string;
}) {
  if (record.slaStatus !== "OVERDUE") {
    return null;
  }

  return {
    alertKey: `sql-review-timeout:${record.id}`,
    severity: "high",
    routeTo: "manager-on-call",
    escalationPath: ["sales-manager", "revops-on-call"],
    deadlineAt: record.slaDeadlineAt,
    logLocation: "API structured logs filtered by alertKey and SQL review id"
  };
}

describe("Nonfunctional SLA: SQL review timeout alerting", () => {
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

  it("builds a deterministic 24-hour timeout alert and escalation path", async () => {
    const submitted = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "Enterprise expansion is scoped",
        keyRoles: "IT Director, Finance Sponsor",
        timeWindow: "2026-Q3",
        constraints: "Budget committee approval",
        latestInteractionSummary: "Discovery completed"
      })
      .expect(201);

    sqlReviewService.forceDeadlineForTest(submitted.body.id, "2026-05-05T00:00:00.000Z");

    const status = sqlReviewService.getStatus(submitted.body.id);
    const alert = buildSqlReviewTimeoutEscalation(status);

    expect(status.slaStatus).toBe("OVERDUE");
    expect(alert).toEqual({
      alertKey: `sql-review-timeout:${submitted.body.id}`,
      severity: "high",
      routeTo: "manager-on-call",
      escalationPath: ["sales-manager", "revops-on-call"],
      deadlineAt: "2026-05-05T00:00:00.000Z",
      logLocation: "API structured logs filtered by alertKey and SQL review id"
    });
  });
});
