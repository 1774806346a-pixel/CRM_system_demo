import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("Account 360 API", () => {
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

  it("returns an account aggregate with timeline, gaps, and risks", async () => {
    const response = await request(app.getHttpServer()).get("/accounts/acct_dev_001/360").expect(200);

    expect(response.body.account.id).toBe("acct_dev_001");
    expect(response.body.leads.length).toBeGreaterThan(0);
    expect(response.body.contacts.length).toBeGreaterThan(0);
    expect(response.body.sqlRecords.length).toBeGreaterThan(0);
    expect(response.body.opportunities.length).toBeGreaterThan(0);
    expect(response.body.timeline.length).toBeGreaterThan(0);
    expect(response.body.recentInteractions.length).toBeGreaterThan(0);
    expect(response.body.coverageGaps).toContain("Procurement Manager");
    expect(response.body.riskSignals.length).toBeGreaterThan(0);
    expect(response.body.contactGraphVersion).toBeTruthy();
    expect(response.body.contactGraphUpdatedAt).toBeTruthy();
    expect(response.body.defaultAccountPageUrl).toBe("http://localhost:5173/accounts/acct_dev_001");
  });

  it("filters sensitive sections when scope=self", async () => {
    const response = await request(app.getHttpServer())
      .get("/accounts/acct_dev_001/360")
      .query({ scope: "self" })
      .expect(200);

    expect(response.body.contacts).toEqual([]);
    expect(response.body.sqlRecords).toEqual([]);
    expect(response.body.opportunities).toEqual([]);
    expect(response.body.riskSignals).toContain("当前视图已按 scope=self 过滤");
  });
});
