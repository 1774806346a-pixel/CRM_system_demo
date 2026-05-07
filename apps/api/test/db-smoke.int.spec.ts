import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";

const prisma = new PrismaClient();

describe("local database migration and seed smoke", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("echoes the seeded tenant-aware account, leads, SQL, and opportunity", async () => {
    const tenantId = "tenant-dev";

    try {
      const [account, leads, sqlRecord, opportunity] = await Promise.all([
        prisma.account.findUnique({
          where: {
            tenantId_normalizedNameHash: {
              tenantId,
              normalizedNameHash: "acme-consulting-hash"
            }
          },
          select: { id: true, tenantId: true, name: true }
        }),
        prisma.lead.findMany({
          where: { tenantId, accountId: "acct_dev_001" },
          orderBy: { id: "asc" },
          select: { id: true, tenantId: true, leadStatus: true, sourceFingerprint: true }
        }),
        prisma.sqlRecord.findUnique({
          where: { id: "sql_dev_001" },
          select: { id: true, tenantId: true, accountId: true, leadId: true, sqlReviewStatus: true }
        }),
        prisma.opportunity.findUnique({
          where: { id: "opp_dev_001" },
          select: { id: true, tenantId: true, accountId: true, sqlId: true, opportunityStage: true }
        })
      ]);

      const echo = {
        account,
        leadCount: leads.length,
        leadIds: leads.map((lead) => lead.id),
        sqlRecord,
        opportunity
      };

      console.info("db-smoke echo", JSON.stringify(echo, null, 2));

      expect(account).toEqual({
        id: "acct_dev_001",
        tenantId,
        name: "Acme Consulting"
      });
      expect(leads).toHaveLength(3);
      expect(leads.map((lead) => lead.id)).toEqual(["lead_dev_001", "lead_dev_002", "lead_dev_003"]);
      expect(leads.every((lead) => lead.tenantId === tenantId)).toBe(true);
      expect(sqlRecord).toMatchObject({
        id: "sql_dev_001",
        tenantId,
        accountId: "acct_dev_001",
        leadId: "lead_dev_001",
        sqlReviewStatus: "APPROVED"
      });
      expect(opportunity).toMatchObject({
        id: "opp_dev_001",
        tenantId,
        accountId: "acct_dev_001",
        sqlId: "sql_dev_001",
        opportunityStage: "QUALIFIED"
      });
    } catch (error) {
      throw new Error(
        [
          "Database smoke failed. Start local PostgreSQL, verify DATABASE_URL, then run:",
          "corepack pnpm --filter @crm/api db:migrate",
          "corepack pnpm --filter @crm/api db:seed",
          "corepack pnpm --filter @crm/api db:smoke",
          `Original error: ${error instanceof Error ? error.message : String(error)}`
        ].join("\n")
      );
    }
  });
});
