CREATE TABLE IF NOT EXISTS "Tenant" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "phase" TEXT NOT NULL DEFAULT 'foundation',
  "isolationMode" TEXT NOT NULL DEFAULT 'application-filter',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "Tenant_phase_idx" ON "Tenant" ("phase");

INSERT INTO "Tenant" ("id", "name", "phase", "isolationMode")
VALUES ('tenant-dev', 'Local Development Tenant', 'foundation', 'application-filter')
ON CONFLICT ("id") DO NOTHING;

ALTER TABLE "Account" DROP CONSTRAINT IF EXISTS "Account_normalizedNameHash_key";
ALTER TABLE "Account" DROP CONSTRAINT IF EXISTS "Account_domain_key";
ALTER TABLE "Lead" DROP CONSTRAINT IF EXISTS "Lead_sourceFingerprint_key";

CREATE UNIQUE INDEX IF NOT EXISTS "Account_tenantId_normalizedNameHash_key"
  ON "Account" ("tenantId", "normalizedNameHash");
CREATE UNIQUE INDEX IF NOT EXISTS "Account_tenantId_domain_key"
  ON "Account" ("tenantId", "domain");
CREATE UNIQUE INDEX IF NOT EXISTS "Lead_tenantId_sourceFingerprint_key"
  ON "Lead" ("tenantId", "sourceFingerprint");
