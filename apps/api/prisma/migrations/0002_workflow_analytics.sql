CREATE TABLE IF NOT EXISTS "RoutingRule" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "priority" INTEGER NOT NULL,
  "region" TEXT,
  "industry" TEXT,
  "accountTier" TEXT,
  "workloadBucket" TEXT,
  "queueName" TEXT NOT NULL,
  "ownerId" TEXT,
  "isManualOverride" BOOLEAN NOT NULL DEFAULT FALSE,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "RoutingHit" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "routingRuleId" TEXT NOT NULL REFERENCES "RoutingRule"("id"),
  "leadId" TEXT NOT NULL REFERENCES "Lead"("id"),
  "queueName" TEXT NOT NULL,
  "ownerId" TEXT,
  "reason" TEXT,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "NurtureSequence" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "channel" TEXT NOT NULL,
  "objective" TEXT,
  "stepCount" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "NurtureEnrollment" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "nurtureSequenceId" TEXT NOT NULL REFERENCES "NurtureSequence"("id"),
  "leadId" TEXT REFERENCES "Lead"("id"),
  "accountId" TEXT REFERENCES "Account"("id"),
  "status" TEXT NOT NULL,
  "currentStep" INTEGER NOT NULL DEFAULT 0,
  "enrolledAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "completedAt" TIMESTAMPTZ,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "OutreachTask" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "leadId" TEXT REFERENCES "Lead"("id"),
  "accountId" TEXT REFERENCES "Account"("id"),
  "sqlId" TEXT REFERENCES "SqlRecord"("id"),
  "opportunityId" TEXT REFERENCES "Opportunity"("id"),
  "nurtureSequenceId" TEXT REFERENCES "NurtureSequence"("id"),
  "enrollmentId" TEXT REFERENCES "NurtureEnrollment"("id"),
  "channel" TEXT NOT NULL,
  "subject" TEXT,
  "recommendedContent" TEXT,
  "finalContent" TEXT,
  "assignedTo" TEXT NOT NULL,
  "dueAt" TIMESTAMPTZ,
  "completedAt" TIMESTAMPTZ,
  "status" TEXT NOT NULL,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "OutreachMessageRevision" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "outreachTaskId" TEXT NOT NULL REFERENCES "OutreachTask"("id"),
  "aiSuggestedContent" TEXT NOT NULL,
  "finalSentContent" TEXT NOT NULL,
  "editedBy" TEXT NOT NULL,
  "reviewedBy" TEXT,
  "reviewedAt" TIMESTAMPTZ,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "AiDecisionLog" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "leadId" TEXT REFERENCES "Lead"("id"),
  "accountId" TEXT REFERENCES "Account"("id"),
  "sqlId" TEXT REFERENCES "SqlRecord"("id"),
  "opportunityId" TEXT REFERENCES "Opportunity"("id"),
  "decisionType" TEXT NOT NULL,
  "modelVersion" TEXT NOT NULL,
  "promptVersion" TEXT NOT NULL,
  "inputSummaryHash" TEXT NOT NULL,
  "confidence" DOUBLE PRECISION NOT NULL,
  "humanConfirmed" BOOLEAN NOT NULL DEFAULT FALSE,
  "humanConfirmedBy" TEXT,
  "humanConfirmedAt" TIMESTAMPTZ,
  "outputSummary" TEXT,
  "latencyMs" INTEGER,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "AttributionTouch" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "leadId" TEXT REFERENCES "Lead"("id"),
  "accountId" TEXT REFERENCES "Account"("id"),
  "sqlId" TEXT REFERENCES "SqlRecord"("id"),
  "opportunityId" TEXT REFERENCES "Opportunity"("id"),
  "touchType" TEXT NOT NULL,
  "sourceChannel" TEXT NOT NULL,
  "sourceCampaign" TEXT,
  "contentAsset" TEXT,
  "touchAt" TIMESTAMPTZ NOT NULL,
  "weight" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "FunnelSnapshot" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "snapshotDate" TIMESTAMPTZ NOT NULL,
  "validLeadCount" INTEGER NOT NULL DEFAULT 0,
  "mqlCount" INTEGER NOT NULL DEFAULT 0,
  "sqlCount" INTEGER NOT NULL DEFAULT 0,
  "opportunityCount" INTEGER NOT NULL DEFAULT 0,
  "sourceChannel" TEXT,
  "industry" TEXT,
  "region" TEXT,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "EventCursor" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "streamName" TEXT NOT NULL,
  "consumerName" TEXT NOT NULL,
  "cursorValue" TEXT NOT NULL,
  "lastProcessedAt" TIMESTAMPTZ,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ,
  UNIQUE ("tenantId", "streamName", "consumerName")
);

CREATE TABLE IF NOT EXISTS "ReplayJob" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL,
  "streamName" TEXT NOT NULL,
  "replayFromCursor" TEXT NOT NULL,
  "replayToCursor" TEXT,
  "status" TEXT NOT NULL,
  "requestedBy" TEXT NOT NULL,
  "startedAt" TIMESTAMPTZ,
  "completedAt" TIMESTAMPTZ,
  "sourceSystem" TEXT,
  "sourceRecordId" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt" TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS "RoutingRule_tenantId_priority_idx" ON "RoutingRule" ("tenantId", "priority");
CREATE INDEX IF NOT EXISTS "RoutingHit_tenantId_leadId_idx" ON "RoutingHit" ("tenantId", "leadId");
CREATE INDEX IF NOT EXISTS "RoutingHit_tenantId_routingRuleId_idx" ON "RoutingHit" ("tenantId", "routingRuleId");
CREATE INDEX IF NOT EXISTS "NurtureSequence_tenantId_active_idx" ON "NurtureSequence" ("tenantId", "active");
CREATE INDEX IF NOT EXISTS "NurtureEnrollment_tenantId_nurtureSequenceId_idx" ON "NurtureEnrollment" ("tenantId", "nurtureSequenceId");
CREATE INDEX IF NOT EXISTS "NurtureEnrollment_tenantId_leadId_idx" ON "NurtureEnrollment" ("tenantId", "leadId");
CREATE INDEX IF NOT EXISTS "OutreachTask_tenantId_status_idx" ON "OutreachTask" ("tenantId", "status");
CREATE INDEX IF NOT EXISTS "OutreachTask_tenantId_assignedTo_idx" ON "OutreachTask" ("tenantId", "assignedTo");
CREATE INDEX IF NOT EXISTS "OutreachMessageRevision_tenantId_outreachTaskId_idx" ON "OutreachMessageRevision" ("tenantId", "outreachTaskId");
CREATE INDEX IF NOT EXISTS "AiDecisionLog_tenantId_decisionType_idx" ON "AiDecisionLog" ("tenantId", "decisionType");
CREATE INDEX IF NOT EXISTS "AiDecisionLog_tenantId_leadId_idx" ON "AiDecisionLog" ("tenantId", "leadId");
CREATE INDEX IF NOT EXISTS "AttributionTouch_tenantId_touchAt_idx" ON "AttributionTouch" ("tenantId", "touchAt");
CREATE INDEX IF NOT EXISTS "AttributionTouch_tenantId_leadId_idx" ON "AttributionTouch" ("tenantId", "leadId");
CREATE INDEX IF NOT EXISTS "FunnelSnapshot_tenantId_snapshotDate_idx" ON "FunnelSnapshot" ("tenantId", "snapshotDate");
CREATE INDEX IF NOT EXISTS "ReplayJob_tenantId_status_idx" ON "ReplayJob" ("tenantId", "status");
