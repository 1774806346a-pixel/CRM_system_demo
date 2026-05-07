DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AiEvidenceKind') THEN
    CREATE TYPE "AiEvidenceKind" AS ENUM ('ENRICHMENT', 'SCORING');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AiHumanConfirmationStatus') THEN
    CREATE TYPE "AiHumanConfirmationStatus" AS ENUM ('PENDING_CONFIRMATION', 'CONFIRMED', 'OVERRIDDEN');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "AiEvidence" (
  "id" TEXT PRIMARY KEY,
  "sourceFingerprint" TEXT NOT NULL,
  "kind" "AiEvidenceKind" NOT NULL,
  "payload" JSONB NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'unknown',
  "modelVersion" TEXT NOT NULL,
  "promptVersion" TEXT,
  "humanConfirmationStatus" "AiHumanConfirmationStatus" NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "AiEvidence_sourceFingerprint_kind_createdAt_idx"
  ON "AiEvidence" ("sourceFingerprint", "kind", "createdAt");
CREATE INDEX IF NOT EXISTS "AiEvidence_createdAt_idx"
  ON "AiEvidence" ("createdAt");
