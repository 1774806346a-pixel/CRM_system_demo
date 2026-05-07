import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("Migration API", () => {
  let app: INestApplication;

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
  });

  afterEach(async () => {
    await app.close();
  });

  it("runs a dry-run import with mapped CSV fields and eligible record counts", async () => {
    const response = await request(app.getHttpServer())
      .post("/migration/imports")
      .send({
        mode: "dry-run",
        ownerDirectory: ["ae_001", "sdr_001"],
        files: {
          accountsCsv: [
            "Account Name,Domain,Owner,Status,Tier,Industry,Region,Legacy ID",
            "Acme Consulting,acme.example.com,ae_001,active,A,Services,East,acct-legacy-1",
            "Dormant Co,dormant.example.com,ae_001,inactive,B,Manufacturing,West,acct-legacy-2"
          ].join("\n"),
          contactsCsv: [
            "Full Name,Email,Account Name,Status,Role",
            "Li Wei,li.wei@acme.example.com,Acme Consulting,active,Champion"
          ].join("\n"),
          leadsCsv: [
            "First Name,Last Name,Email,Company,Owner,Lead Status,Lead Score,Source Fingerprint,Valid",
            "Chen,Yu,chen.yu@acme.example.com,Acme Consulting,sdr_001,MQL,72,lead-legacy-1,true",
            "Discard,Me,discard@example.com,Acme Consulting,sdr_001,DISCARDED,20,lead-legacy-2,false"
          ].join("\n"),
          opportunitiesCsv: [
            "Opportunity Name,Account Name,Owner,Stage,Amount,Close Date,Key Summary,Legacy ID",
            "Acme Expansion,Acme Consulting,ae_001,DISCOVERY,120000,2026-07-30,Next phase expansion,opp-legacy-1"
          ].join("\n")
        }
      })
      .expect(201);

    expect(response.body.mode).toBe("dry-run");
    expect(response.body.status).toBe("READY");
    expect(response.body.summary.accounts.received).toBe(2);
    expect(response.body.summary.accounts.eligible).toBe(1);
    expect(response.body.summary.contacts.eligible).toBe(1);
    expect(response.body.summary.leads.eligible).toBe(1);
    expect(response.body.summary.opportunities.eligible).toBe(1);
    expect(response.body.summary.overall.blockingIssues).toBe(0);
    expect(response.body.mappings.accounts.accountName).toBe("Account Name");
    expect(response.body.mappings.opportunities.stage).toBe("Stage");
  });

  it("produces a blocked manual review report for duplicate accounts, missing owners, and invalid stages", async () => {
    const response = await request(app.getHttpServer())
      .post("/migration/imports")
      .send({
        mode: "commit",
        ownerDirectory: ["ae_001"],
        files: {
          accountsCsv: [
            "Account Name,Domain,Owner,Status,Legacy ID",
            "Acme Consulting,acme.example.com,ae_001,active,acct-legacy-1",
            "Acme Consulting,acme-two.example.com,ae_001,active,acct-legacy-2"
          ].join("\n"),
          contactsCsv: [
            "Full Name,Email,Account Name,Status",
            "Li Wei,li.wei@acme.example.com,Acme Consulting,active"
          ].join("\n"),
          leadsCsv: [
            "First Name,Last Name,Email,Company,Owner,Lead Status,Lead Score,Source Fingerprint,Valid",
            "Chen,Yu,chen.yu@acme.example.com,Acme Consulting,,MQL,72,lead-legacy-1,true"
          ].join("\n"),
          opportunitiesCsv: [
            "Opportunity Name,Account Name,Owner,Stage,Key Summary,Legacy ID",
            "Acme Expansion,Acme Consulting,,PIPELINE_REVIEW,Next phase expansion,opp-legacy-1"
          ].join("\n")
        }
      })
      .expect(201);

    expect(response.body.mode).toBe("commit");
    expect(response.body.status).toBe("BLOCKED");
    expect(response.body.applied).toBe(false);

    const codes = response.body.manualReview.map((item: { code: string }) => item.code);
    expect(codes).toContain("DUPLICATE_ACCOUNT");
    expect(codes).toContain("OWNER_MISSING");
    expect(codes).toContain("INVALID_STAGE");
    expect(response.body.summary.overall.blockingIssues).toBeGreaterThanOrEqual(3);
  });

  it("imports only valid leads created in the last 12 months for the pilot scope", async () => {
    const response = await request(app.getHttpServer())
      .post("/migration/imports")
      .send({
        mode: "dry-run",
        ownerDirectory: ["ae_001", "sdr_001"],
        files: {
          accountsCsv: [
            "Account Name,Domain,Owner,Status,Tier,Industry,Region,Legacy ID",
            "Acme Consulting,acme.example.com,ae_001,active,A,Services,East,acct-legacy-1"
          ].join("\n"),
          contactsCsv: [
            "Full Name,Email,Account Name,Status,Role",
            "Li Wei,li.wei@acme.example.com,Acme Consulting,active,Champion"
          ].join("\n"),
          leadsCsv: [
            "First Name,Last Name,Email,Company,Owner,Lead Status,Lead Score,Source Fingerprint,Valid,Created Date",
            "Recent,Lead,recent@acme.example.com,Acme Consulting,sdr_001,MQL,72,lead-recent,true,2026-04-15",
            "Old,Lead,old@acme.example.com,Acme Consulting,sdr_001,MQL,72,lead-old,true,2025-04-30",
            "Invalid,Lead,invalid@acme.example.com,Acme Consulting,sdr_001,MQL,72,lead-invalid,false,2026-04-15"
          ].join("\n"),
          opportunitiesCsv: [
            "Opportunity Name,Account Name,Owner,Stage,Amount,Close Date,Key Summary,Legacy ID",
            "Acme Expansion,Acme Consulting,ae_001,DISCOVERY,120000,2026-07-30,Next phase expansion,opp-legacy-1"
          ].join("\n")
        }
      })
      .expect(201);

    expect(response.body.status).toBe("READY");
    expect(response.body.summary.leads.received).toBe(3);
    expect(response.body.summary.leads.eligible).toBe(1);
    expect(response.body.summary.leads.skipped).toBe(2);
    expect(response.body.mappings.leads.createdDate).toBe("Created Date");
  });

  it("commits a pilot import and rolls it back by run id", async () => {
    const commitResponse = await request(app.getHttpServer())
      .post("/migration/imports")
      .send({
        mode: "commit",
        ownerDirectory: ["ae_001", "sdr_001"],
        files: {
          accountsCsv: [
            "Account Name,Domain,Owner,Status,Tier,Industry,Region,Legacy ID",
            "Northwind, northwind.example.com ,ae_001,active,A,SaaS,North,acct-legacy-9"
          ].join("\n"),
          contactsCsv: [
            "Full Name,Email,Account Name,Status,Role",
            "Ava Sun,ava@northwind.example.com,Northwind,active,Decision Maker"
          ].join("\n"),
          leadsCsv: [
            "First Name,Last Name,Email,Company,Owner,Lead Status,Lead Score,Source Fingerprint,Valid",
            "Ava,Sun,ava@northwind.example.com,Northwind,sdr_001,ROUTED,81,lead-legacy-9,true"
          ].join("\n"),
          opportunitiesCsv: [
            "Opportunity Name,Account Name,Owner,Stage,Amount,Close Date,Key Summary,Legacy ID",
            "Northwind Platform,Northwind,ae_001,PROPOSAL,300000,2026-09-30,Platform consolidation,opp-legacy-9"
          ].join("\n")
        }
      })
      .expect(201);

    expect(commitResponse.body.status).toBe("COMMITTED");
    expect(commitResponse.body.applied).toBe(true);
    expect(commitResponse.body.summary.overall.createdRecords).toBe(4);

    const rollbackResponse = await request(app.getHttpServer())
      .post("/migration/imports")
      .send({
        mode: "rollback",
        targetRunId: commitResponse.body.runId
      })
      .expect(201);

    expect(rollbackResponse.body.status).toBe("ROLLED_BACK");
    expect(rollbackResponse.body.summary.overall.rolledBackRecords).toBe(4);
  });
});
