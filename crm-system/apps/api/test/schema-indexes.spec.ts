import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const prismaDir = join(process.cwd(), "prisma");
const schema = readFileSync(join(prismaDir, "schema.prisma"), "utf8");
const queryCoverageMigration = readFileSync(
  join(prismaDir, "migrations", "0007_query_coverage_indexes.sql"),
  "utf8"
);

function modelBlock(modelName: string) {
  const match = schema.match(new RegExp(`model ${modelName} \\{[\\s\\S]*?\\n\\}`));
  expect(match, `${modelName} model should exist`).not.toBeNull();
  return match?.[0] ?? "";
}

describe("Prisma schema query coverage indexes", () => {
  it("covers common tenant-scoped lead lookup dimensions", () => {
    const lead = modelBlock("Lead");

    expect(lead).toContain("@@unique([tenantId, sourceFingerprint])");
    expect(lead).toContain("@@index([tenantId, leadStatus, createdAt])");
    expect(lead).toContain("@@index([tenantId, sourceChannel, createdAt])");
    expect(lead).toContain("@@index([tenantId, emailDomain])");
  });

  it("covers account identity and matching dimensions", () => {
    const account = modelBlock("Account");

    expect(account).toContain("@@unique([tenantId, normalizedNameHash])");
    expect(account).toContain("@@unique([tenantId, domain])");
    expect(account).toContain("@@index([tenantId, normalizedName])");
    expect(account).toContain("@@index([tenantId, industry, region])");
  });

  it("covers SQL and opportunity pipeline queries", () => {
    const sqlRecord = modelBlock("SqlRecord");
    const opportunity = modelBlock("Opportunity");

    expect(sqlRecord).toContain("@@index([tenantId, sqlReviewStatus, createdAt])");
    expect(sqlRecord).toContain("@@index([tenantId, leadId])");
    expect(opportunity).toContain("@@index([tenantId, opportunityStage, expectedCloseDate])");
    expect(opportunity).toContain("@@index([tenantId, ownerId, opportunityStage])");
    expect(opportunity).toContain("@@index([tenantId, sqlId])");
  });

  it("covers attribution windows and source efficiency queries", () => {
    const attributionTouch = modelBlock("AttributionTouch");
    const funnelSnapshot = modelBlock("FunnelSnapshot");

    expect(attributionTouch).toContain("@@index([tenantId, touchAt, sourceChannel])");
    expect(attributionTouch).toContain("@@index([tenantId, opportunityId, touchAt])");
    expect(attributionTouch).toContain("@@index([tenantId, sourceChannel, touchAt])");
    expect(funnelSnapshot).toContain("@@index([tenantId, snapshotDate, sourceChannel])");
  });

  it("covers AI evidence by entity, model, and review status", () => {
    const aiEvidence = modelBlock("AiEvidence");
    const aiDecisionLog = modelBlock("AiDecisionLog");

    expect(aiEvidence).toContain("@@index([sourceFingerprint, modelVersion, humanConfirmationStatus, createdAt])");
    expect(aiEvidence).toContain("@@index([modelVersion, humanConfirmationStatus, createdAt])");
    expect(aiDecisionLog).toContain("@@index([tenantId, decisionType, modelVersion, createdAt])");
    expect(aiDecisionLog).toContain("@@index([tenantId, modelVersion, humanConfirmed, createdAt])");
    expect(aiDecisionLog).toContain("@@index([tenantId, accountId])");
    expect(aiDecisionLog).toContain("@@index([tenantId, sqlId])");
    expect(aiDecisionLog).toContain("@@index([tenantId, opportunityId])");
  });
});

describe("query coverage migration", () => {
  it("creates the indexes required by the schema coverage contract", () => {
    const expectedIndexNames = [
      "Account_tenantId_normalizedName_idx",
      "Account_tenantId_industry_region_idx",
      "Lead_tenantId_leadStatus_createdAt_idx",
      "Lead_tenantId_sourceChannel_createdAt_idx",
      "Lead_tenantId_emailDomain_idx",
      "SqlRecord_tenantId_sqlReviewStatus_createdAt_idx",
      "SqlRecord_tenantId_leadId_idx",
      "Opportunity_tenantId_opportunityStage_expectedCloseDate_idx",
      "Opportunity_tenantId_ownerId_opportunityStage_idx",
      "Opportunity_tenantId_sqlId_idx",
      "AiDecisionLog_tenantId_decisionType_modelVersion_createdAt_idx",
      "AiDecisionLog_tenantId_modelVersion_humanConfirmed_createdAt_idx",
      "AiDecisionLog_tenantId_accountId_idx",
      "AiDecisionLog_tenantId_sqlId_idx",
      "AiDecisionLog_tenantId_opportunityId_idx",
      "AiEvidence_sourceFingerprint_modelVersion_humanConfirmationStatus_createdAt_idx",
      "AiEvidence_modelVersion_humanConfirmationStatus_createdAt_idx",
      "AttributionTouch_tenantId_touchAt_sourceChannel_idx",
      "AttributionTouch_tenantId_opportunityId_touchAt_idx",
      "AttributionTouch_tenantId_sourceChannel_touchAt_idx",
      "FunnelSnapshot_tenantId_snapshotDate_sourceChannel_idx"
    ];

    for (const indexName of expectedIndexNames) {
      expect(queryCoverageMigration).toContain(`CREATE INDEX IF NOT EXISTS "${indexName}"`);
    }
  });
});
