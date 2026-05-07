import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { LeadService } from "../src/modules/lead/lead.service.js";
import { SqlReviewService } from "../src/modules/sql-review/sql-review.service.js";

describe("Outreach & Nurture API", () => {
  let app: INestApplication;
  let leadService: LeadService;
  let sqlReviewService: SqlReviewService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    leadService = app.get(LeadService);
    sqlReviewService = app.get(SqlReviewService);
  });

  afterEach(async () => {
    await app.close();
  });

  it("starts, pauses, resumes, reschedules and inserts manual steps", async () => {
    const sequence = await request(app.getHttpServer())
      .post("/outreach/start")
      .send({
        leadId: "lead_dev_001",
        assignedTo: "sdr_001"
      })
      .expect(201);

    expect(sequence.body.steps).toHaveLength(3);
    expect(sequence.body.scheduledJobs).toHaveLength(3);

    const paused = await request(app.getHttpServer()).post(`/nurture/${sequence.body.id}/pause`).send({}).expect(201);
    expect(paused.body.status).toBe("paused");
    expect(paused.body.scheduledJobs.every((job: { status: string }) => job.status === "paused")).toBe(true);

    const resumed = await request(app.getHttpServer()).post(`/nurture/${sequence.body.id}/resume`).send({}).expect(201);
    expect(resumed.body.status).toBe("active");

    const rescheduled = await request(app.getHttpServer())
      .post(`/nurture/${sequence.body.id}/reschedule`)
      .send({
        stepId: sequence.body.steps[1].id,
        dueAt: "2026-05-10T10:00:00.000Z"
      })
      .expect(201);
    expect(rescheduled.body.steps[1].dueAt).toBe("2026-05-10T10:00:00.000Z");
    expect(rescheduled.body.scheduledJobs[1].runAt).toBe("2026-05-10T10:00:00.000Z");

    const manualStep = await request(app.getHttpServer())
      .post(`/nurture/${sequence.body.id}/manual-step`)
      .send({
        content: "Call procurement manager manually",
        dueAt: "2026-05-09T10:00:00.000Z"
      })
      .expect(201);
    expect(manualStep.body.kind).toBe("manual");
  });

  it("suppresses duplicate send events, writes audit history, and updates lead/sql signals", async () => {
    const sql = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进数据治理项目",
        keyRoles: "IT Director",
        timeWindow: "2026-Q3",
        constraints: "预算审批中",
        latestInteractionSummary: "初始记录"
      })
      .expect(201);

    const sequence = await request(app.getHttpServer())
      .post("/outreach/start")
      .send({
        leadId: "lead_dev_002",
        sqlId: sql.body.id,
        assignedTo: "sdr_001"
      })
      .expect(201);

    const firstStepId = sequence.body.steps[0].id;

    const revision = await request(app.getHttpServer())
      .post(`/outreach/${firstStepId}/revisions`)
      .send({
        aiSuggestedContent: "Hello from AI",
        finalSentContent: "Hello from salesperson",
        editedBy: "sdr_001"
      })
      .expect(201);

    expect(revision.body.diffStatus).toBe("modified");

    const firstSend = await request(app.getHttpServer())
      .post(`/outreach/${sequence.body.id}/result`)
      .send({
        stepId: firstStepId,
        result: "sent"
      })
      .expect(201);

    expect(firstSend.body.duplicateSuppressed).toBe(false);
    expect(firstSend.body.sequence.scheduledJobs[0].status).toBe("sent");

    const duplicateSend = await request(app.getHttpServer())
      .post(`/outreach/${sequence.body.id}/result`)
      .send({
        stepId: firstStepId,
        result: "sent"
      })
      .expect(201);

    expect(duplicateSend.body.duplicateSuppressed).toBe(true);

    await request(app.getHttpServer())
      .post(`/outreach/${sequence.body.id}/result`)
      .send({
        stepId: firstStepId,
        result: "booked"
      })
      .expect(201);

    expect(leadService.findById("lead_dev_002").leadStatus).toBe("ROUTED");
    expect(sqlReviewService.getStatus(sql.body.id).latestInteractionSummary).toContain("outreach:booked");

    const history = await request(app.getHttpServer()).get(`/outreach/${firstStepId}/revisions`).expect(200);
    expect(history.body).toHaveLength(1);
    expect(history.body[0].outreachTaskId).toBe(firstStepId);
  });

  it("records diff history for edited drafts", async () => {
    const revision = await request(app.getHttpServer())
      .post("/outreach/task-001/revisions")
      .send({
        aiSuggestedContent: "Hello from AI",
        finalSentContent: "Hello from salesperson",
        editedBy: "sdr_001"
      })
      .expect(201);

    expect(revision.body.diffStatus).toBe("modified");

    const history = await request(app.getHttpServer()).get("/outreach/task-001/revisions").expect(200);
    expect(history.body).toHaveLength(1);
    expect(history.body[0].editedBy).toBe("sdr_001");
  });
});
