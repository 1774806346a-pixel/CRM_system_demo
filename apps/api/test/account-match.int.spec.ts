import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { AccountMatchService } from "../src/modules/account-match/account-match.service.js";

describe("Account Match API", () => {
  let app: INestApplication;
  let accountMatchService: AccountMatchService;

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
    accountMatchService = app.get(AccountMatchService);
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns a single high-confidence match on exact domain", async () => {
    const response = await request(app.getHttpServer())
      .get("/account-match")
      .query({ companyName: "Acme Consulting", domain: "acme.example.com" })
      .expect(200);

    expect(response.body.matched).toBe(true);
    expect(response.body.reason).toBe("domain-exact");
    expect(response.body.candidates).toHaveLength(1);
    expect(response.body.candidates[0].accountId).toBe("acct_acme_global");
  });

  it("returns multiple candidates on ambiguous fuzzy name matches", async () => {
    const response = await request(app.getHttpServer())
      .get("/account-match")
      .query({ companyName: "Acme" })
      .expect(200);

    expect(response.body.matched).toBe(false);
    expect(response.body.reason).toBe("name-ambiguous");
    expect(response.body.candidates.length).toBeGreaterThan(1);
  });

  it("returns unmatched when no domain or fuzzy strategy finds a hit", async () => {
    const response = await request(app.getHttpServer())
      .get("/account-match")
      .query({ companyName: "Unknown Holdings", domain: "unknown.example.com" })
      .expect(200);

    expect(response.body.matched).toBe(false);
    expect(response.body.reason).toBe("unmatched");
    expect(response.body.candidates).toEqual([]);
  });

  it("queues manual rebind requests into the conflict queue", async () => {
    const response = await request(app.getHttpServer())
      .post("/account-match/rebind")
      .send({
        leadId: "lead_dev_001",
        targetAccountId: "acct_beta_data",
        reason: "sales-owner-manual-override"
      })
      .expect(201);

    expect(response.body.conflictQueued).toBe(true);
    expect(accountMatchService.getConflictQueueSize()).toBe(1);
  });
});
