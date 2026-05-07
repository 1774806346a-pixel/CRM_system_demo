import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("Tenant isolation", () => {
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

  it("deduplicates leads only within the active tenant", async () => {
    const payload = {
      firstName: "Same",
      lastName: "Fingerprint",
      companyName: "Shared Name Co",
      sourceFingerprint: "shared-source-fingerprint"
    };

    const tenantAFirst = await request(app.getHttpServer())
      .post("/leads")
      .set("X-Tenant-Id", "tenant-a")
      .send(payload)
      .expect(201);

    const tenantASecond = await request(app.getHttpServer())
      .post("/leads")
      .set("X-Tenant-Id", "tenant-a")
      .send(payload)
      .expect(201);

    const tenantBFirst = await request(app.getHttpServer())
      .post("/leads")
      .set("X-Tenant-Id", "tenant-b")
      .send(payload)
      .expect(201);

    expect(tenantAFirst.body.duplicate).toBe(false);
    expect(tenantASecond.body.duplicate).toBe(true);
    expect(tenantBFirst.body.duplicate).toBe(false);
    expect(tenantAFirst.body.lead.id).toBe(tenantASecond.body.lead.id);
    expect(tenantBFirst.body.lead.id).not.toBe(tenantAFirst.body.lead.id);
    expect(tenantAFirst.body.lead.tenantId).toBe("tenant-a");
    expect(tenantBFirst.body.lead.tenantId).toBe("tenant-b");
  });

  it("does not expose a lead across tenant boundaries", async () => {
    const createResponse = await request(app.getHttpServer())
      .post("/leads")
      .set("X-Tenant-Id", "tenant-a")
      .send({
        firstName: "Hidden",
        companyName: "Tenant A Only",
        sourceFingerprint: "tenant-a-only-lead"
      })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/leads/${createResponse.body.lead.id}`)
      .set("X-Tenant-Id", "tenant-b")
      .expect(404);

    const visibleResponse = await request(app.getHttpServer())
      .get(`/leads/${createResponse.body.lead.id}`)
      .set("X-Tenant-Id", "tenant-a")
      .expect(200);

    expect(visibleResponse.body.id).toBe(createResponse.body.lead.id);
    expect(visibleResponse.body.tenantId).toBe("tenant-a");
  });
});
