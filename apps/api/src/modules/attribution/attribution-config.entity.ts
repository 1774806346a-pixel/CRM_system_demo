import type { AttributionModel } from "./attribution.types.js";

export interface AttributionRuleConfigEntity {
  id: string;
  tenantId: string;
  defaultModel: AttributionModel;
  attributionWindowDays: number;
  dedupWindowHours: number;
  anchorStage: string;
  touchPriority: readonly string[];
  dedupeDimensions: readonly string[];
  active: boolean;
  sourceSystem?: string | null;
  sourceRecordId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

