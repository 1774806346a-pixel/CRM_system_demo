CREATE TABLE IF NOT EXISTS "AttributionRuleConfig" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "defaultModel" TEXT NOT NULL,
  "attributionWindowDays" INTEGER NOT NULL,
  "dedupWindowHours" INTEGER NOT NULL,
  "anchorStage" TEXT NOT NULL,
  "touchPriority" JSONB NOT NULL,
  "dedupeDimensions" JSONB NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS "AttributionRuleConfig_tenantId_active_idx" ON "AttributionRuleConfig" ("tenantId", "active");

ALTER TABLE "FunnelSnapshot" ADD COLUMN IF NOT EXISTS "winCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "FunnelSnapshot" ADD COLUMN IF NOT EXISTS "attributionModel" TEXT;
ALTER TABLE "FunnelSnapshot" ADD COLUMN IF NOT EXISTS "definitionVersion" TEXT;
