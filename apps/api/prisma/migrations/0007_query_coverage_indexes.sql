CREATE INDEX IF NOT EXISTS "Account_tenantId_normalizedName_idx"
  ON "Account" ("tenantId", "normalizedName");
CREATE INDEX IF NOT EXISTS "Account_tenantId_industry_region_idx"
  ON "Account" ("tenantId", "industry", "region");

CREATE INDEX IF NOT EXISTS "Lead_tenantId_leadStatus_createdAt_idx"
  ON "Lead" ("tenantId", "leadStatus", "createdAt");
CREATE INDEX IF NOT EXISTS "Lead_tenantId_sourceChannel_createdAt_idx"
  ON "Lead" ("tenantId", "sourceChannel", "createdAt");
CREATE INDEX IF NOT EXISTS "Lead_tenantId_emailDomain_idx"
  ON "Lead" ("tenantId", "emailDomain");

CREATE INDEX IF NOT EXISTS "SqlRecord_tenantId_sqlReviewStatus_createdAt_idx"
  ON "SqlRecord" ("tenantId", "sqlReviewStatus", "createdAt");
CREATE INDEX IF NOT EXISTS "SqlRecord_tenantId_leadId_idx"
  ON "SqlRecord" ("tenantId", "leadId");

CREATE INDEX IF NOT EXISTS "Opportunity_tenantId_opportunityStage_expectedCloseDate_idx"
  ON "Opportunity" ("tenantId", "opportunityStage", "expectedCloseDate");
CREATE INDEX IF NOT EXISTS "Opportunity_tenantId_ownerId_opportunityStage_idx"
  ON "Opportunity" ("tenantId", "ownerId", "opportunityStage");
CREATE INDEX IF NOT EXISTS "Opportunity_tenantId_sqlId_idx"
  ON "Opportunity" ("tenantId", "sqlId");

CREATE INDEX IF NOT EXISTS "AiDecisionLog_tenantId_decisionType_modelVersion_createdAt_idx"
  ON "AiDecisionLog" ("tenantId", "decisionType", "modelVersion", "createdAt");
CREATE INDEX IF NOT EXISTS "AiDecisionLog_tenantId_modelVersion_humanConfirmed_createdAt_idx"
  ON "AiDecisionLog" ("tenantId", "modelVersion", "humanConfirmed", "createdAt");
CREATE INDEX IF NOT EXISTS "AiDecisionLog_tenantId_accountId_idx"
  ON "AiDecisionLog" ("tenantId", "accountId");
CREATE INDEX IF NOT EXISTS "AiDecisionLog_tenantId_sqlId_idx"
  ON "AiDecisionLog" ("tenantId", "sqlId");
CREATE INDEX IF NOT EXISTS "AiDecisionLog_tenantId_opportunityId_idx"
  ON "AiDecisionLog" ("tenantId", "opportunityId");

CREATE INDEX IF NOT EXISTS "AiEvidence_sourceFingerprint_modelVersion_humanConfirmationStatus_createdAt_idx"
  ON "AiEvidence" ("sourceFingerprint", "modelVersion", "humanConfirmationStatus", "createdAt");
CREATE INDEX IF NOT EXISTS "AiEvidence_modelVersion_humanConfirmationStatus_createdAt_idx"
  ON "AiEvidence" ("modelVersion", "humanConfirmationStatus", "createdAt");

CREATE INDEX IF NOT EXISTS "AttributionTouch_tenantId_touchAt_sourceChannel_idx"
  ON "AttributionTouch" ("tenantId", "touchAt", "sourceChannel");
CREATE INDEX IF NOT EXISTS "AttributionTouch_tenantId_opportunityId_touchAt_idx"
  ON "AttributionTouch" ("tenantId", "opportunityId", "touchAt");
CREATE INDEX IF NOT EXISTS "AttributionTouch_tenantId_sourceChannel_touchAt_idx"
  ON "AttributionTouch" ("tenantId", "sourceChannel", "touchAt");

CREATE INDEX IF NOT EXISTS "FunnelSnapshot_tenantId_snapshotDate_sourceChannel_idx"
  ON "FunnelSnapshot" ("tenantId", "snapshotDate", "sourceChannel");
