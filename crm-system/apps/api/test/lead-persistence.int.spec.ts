import "reflect-metadata";
import { PrismaClient } from "@prisma/client";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

const prisma = new PrismaClient();

describe("Lead database persistence", () => {
  let app: INestApplication;
  let sourceFingerprint: string;

  beforeEach(async () => {
    process.env.CRM_ENABLE_LEAD_DB_PERSISTENCE = "true";
    sourceFingerprint = `lead-db-persistence-${Date.now()}-${Math.random().toString(16).slice(2)}`;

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
    await prisma.lead.deleteMany({
      where: {
        tenantId: "tenant-dev",
        sourceFingerprint
      }
    });
    await app.close();
    delete process.env.CRM_ENABLE_LEAD_DB_PERSISTENCE;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("persists a newly created lead to PostgreSQL", async () => {
    const response = await request(app.getHttpServer())
      .post("/leads")
      .send({
        firstName: "真实",
        lastName: "客户",
        email: "real.customer@example.cn",
        companyName: "真实数据库客户",
        sourceChannel: "公开表单",
        sourceFingerprint
      })
      .expect(201);

    const stored = await prisma.lead.findUnique({
      where: {
        tenantId_sourceFingerprint: {
          tenantId: "tenant-dev",
          sourceFingerprint: response.body.lead.sourceFingerprint
        }
      }
    });

    expect(stored?.companyName).toBe("真实数据库客户");
    expect(stored?.email).toBe("real.customer@example.cn");
  });
});
