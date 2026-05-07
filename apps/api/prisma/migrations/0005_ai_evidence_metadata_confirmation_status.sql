DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'AiHumanConfirmationStatus'
      AND e.enumlabel = 'PENDING_REVIEW'
  ) THEN
    ALTER TYPE "AiHumanConfirmationStatus" RENAME VALUE 'PENDING_REVIEW' TO 'PENDING_CONFIRMATION';
  END IF;
END $$;

ALTER TABLE "AiEvidence"
  ADD COLUMN IF NOT EXISTS "provider" TEXT NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS "promptVersion" TEXT;
