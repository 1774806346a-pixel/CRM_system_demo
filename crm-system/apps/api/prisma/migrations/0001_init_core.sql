DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'LeadStatus') THEN
    CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'VALIDATED', 'MQL', 'ROUTED', 'DISCARDED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SqlReviewStatus') THEN
    CREATE TYPE "SqlReviewStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OpportunityStage') THEN
    CREATE TYPE "OpportunityStage" AS ENUM ('QUALIFIED', 'DISCOVERY', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'IcpFit') THEN
    CREATE TYPE "IcpFit" AS ENUM ('A', 'B', 'C', 'D');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "Account" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "normalizedName" TEXT NOT NULL,
  "normalizedNameHash" TEXT NOT NULL UNIQUE,
  "website" TEXT,
  "domain" TEXT UNIQUE,
  "industry" TEXT,
  "region" TEXT,
  "accountTier" TEXT,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "Contact" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "accountId" TEXT NOT NULL REFERENCES "Account"("id"),
  "firstName" TEXT,
  "lastName" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "emailDomain" TEXT,
  "roleLabel" TEXT,
  "jobTitle" TEXT,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "Lead" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "accountId" TEXT REFERENCES "Account"("id"),
  "contactId" TEXT REFERENCES "Contact"("id"),
  "firstName" TEXT,
  "lastName" TEXT,
  "fullName" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "emailDomain" TEXT,
  "companyName" TEXT NOT NULL,
  "companyNormalizedName" TEXT NOT NULL,
  "companyNameHash" TEXT NOT NULL,
  "sourceFingerprint" TEXT NOT NULL UNIQUE,
  "jobTitle" TEXT,
  "sourceChannel" TEXT,
  "sourceCampaign" TEXT,
  "leadScore" INTEGER NOT NULL DEFAULT 0,
  "icpFit" "IcpFit",
  "leadStatus" "LeadStatus" NOT NULL DEFAULT 'NEW',
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "SqlRecord" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "leadId" TEXT NOT NULL REFERENCES "Lead"("id"),
  "accountId" TEXT NOT NULL REFERENCES "Account"("id"),
  "primaryContactId" TEXT REFERENCES "Contact"("id"),
  "sqlReviewStatus" "SqlReviewStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
  "rejectionReason" TEXT,
  "needScenario" TEXT NOT NULL,
  "keyRoles" TEXT NOT NULL,
  "timeWindow" TEXT NOT NULL,
  "constraints" TEXT NOT NULL,
  "latestInteractionSummary" TEXT NOT NULL,
  "submittedBy" TEXT NOT NULL,
  "reviewedBy" TEXT,
  "reviewedAt" TIMESTAMPTZ,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "Opportunity" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "accountId" TEXT NOT NULL REFERENCES "Account"("id"),
  "sqlId" TEXT NOT NULL REFERENCES "SqlRecord"("id"),
  "name" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "expectedValue" DECIMAL(14,2),
  "expectedCloseDate" TIMESTAMPTZ,
  "opportunityStage" "OpportunityStage" NOT NULL DEFAULT 'QUALIFIED',
  "probability" INTEGER NOT NULL DEFAULT 0,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS "Account_tenantId_name_idx" ON "Account" ("tenantId", "name");
CREATE INDEX IF NOT EXISTS "Contact_tenantId_accountId_idx" ON "Contact" ("tenantId", "accountId");
CREATE INDEX IF NOT EXISTS "Lead_tenantId_companyName_idx" ON "Lead" ("tenantId", "companyName");
CREATE INDEX IF NOT EXISTS "Lead_tenantId_leadStatus_idx" ON "Lead" ("tenantId", "leadStatus");
CREATE INDEX IF NOT EXISTS "SqlRecord_tenantId_sqlReviewStatus_idx" ON "SqlRecord" ("tenantId", "sqlReviewStatus");
CREATE INDEX IF NOT EXISTS "SqlRecord_tenantId_accountId_idx" ON "SqlRecord" ("tenantId", "accountId");
CREATE INDEX IF NOT EXISTS "Opportunity_tenantId_opportunityStage_idx" ON "Opportunity" ("tenantId", "opportunityStage");
CREATE INDEX IF NOT EXISTS "Opportunity_tenantId_accountId_idx" ON "Opportunity" ("tenantId", "accountId");
