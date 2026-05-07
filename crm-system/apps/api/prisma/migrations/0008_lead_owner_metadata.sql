ALTER TABLE "Lead"
  ADD COLUMN IF NOT EXISTS "ownerId" TEXT,
  ADD COLUMN IF NOT EXISTS "ownerTeamId" TEXT;

CREATE INDEX IF NOT EXISTS "Lead_tenantId_ownerId_idx"
  ON "Lead" ("tenantId", "ownerId");

CREATE INDEX IF NOT EXISTS "Lead_tenantId_ownerTeamId_idx"
  ON "Lead" ("tenantId", "ownerTeamId");
