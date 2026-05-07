import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../../src/app.module.js";

function buildLeadsCsv(count: number) {
  const rows = ["First Name,Last Name,Email,Company,Owner,Lead Status,Lead Score,Source Fingerprint,Valid"];

  for (let index = 1; index <= count; index += 1) {
    const owner = index % 50 === 0 ? "" : "sdr_001";
    rows.push(
      `Batch${index},Lead,batch.${index}@acme.example.com,Acme Consulting,${owner},MQL,72,batch-capacity-${index},true`
    );
  }

  return rows.join("\n");
}

describe("Nonfunctional capacity: batch operations", () => {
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

  it("validates a batch of at least 200 leads and compensates failures into manual review", async () => {
    const response = await request(app.getHttpServer())
      .post("/migration/imports")
      .send({
        mode: "dry-run",
        ownerDirectory: ["ae_001", "sdr_001"],
        files: {
          accountsCsv: [
            "Account Name,Domain,Owner,Status,Tier,Industry,Region,Legacy ID",
            "Acme Consulting,acme.example.com,ae_001,active,A,Services,East,acct-batch-1"
          ].join("\n"),
          leadsCsv: buildLeadsCsv(200)
        }
      })
      .expect(201);

    expect(response.body.summary.leads.received).toBe(200);
    expect(response.body.summary.leads.eligible).toBe(200);
    expect(response.body.summary.leads.created).toBe(196);
    expect(response.body.summary.leads.manualReview).toBe(4);
    expect(response.body.status).toBe("BLOCKED");
    expect(response.body.applied).toBe(false);
    expect(response.body.manualReview).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "OWNER_MISSING",
          severity: "blocking",
          manualReview: true,
          suggestedAction: "Assign an owner before committing the batch."
        })
      ])
    );
  });
});
