export interface FunnelSnapshotEntity {
  id: string;
  tenantId: string;
  snapshotDate: Date;
  validLeadCount: number;
  mqlCount: number;
  sqlCount: number;
  opportunityCount: number;
  winCount: number;
  attributionModel?: string | null;
  definitionVersion?: string | null;
  sourceChannel?: string | null;
  industry?: string | null;
  region?: string | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface EventCursorEntity {
  id: string;
  tenantId: string;
  streamName: string;
  consumerName: string;
  cursorValue: string;
  lastProcessedAt?: Date | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface ReplayJobEntity {
  id: string;
  tenantId: string;
  streamName: string;
  replayFromCursor: string;
  replayToCursor?: string | null;
  status: string;
  requestedBy: string;
  startedAt?: Date | null;
  completedAt?: Date | null;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
