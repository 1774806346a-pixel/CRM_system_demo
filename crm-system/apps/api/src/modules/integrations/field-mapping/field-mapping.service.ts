import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ConflictResolverService } from "../conflicts/conflict-resolver.service.js";
import type {
  ResolveConflictInput,
  ResolveConflictResult,
  FieldMappingConfig,
  FieldMappingRule,
  IntegrationObjectType,
  IntegrationRecordState,
  IntegrationSourceSystem,
  RegisterRecordInput,
  SourceOfTruthConfig,
  SyncRecordInput,
  SyncRecordResult
} from "./field-mapping.entity.js";

const INTERNAL_PRIORITY = ["internal", "salesforce", "hubspot", "email", "webhook"] as const;
const SALES_PRIORITY = ["salesforce", "hubspot", "internal", "email", "webhook"] as const;
const MARKETING_PRIORITY = ["hubspot", "salesforce", "internal", "email", "webhook"] as const;

const FIELD_MAPPING_CONFIGS: readonly FieldMappingConfig[] = [
  {
    objectType: "Lead",
    sourceOfTruth: {
      objectType: "Lead",
      primarySourceSystem: "internal",
      priorityOrder: INTERNAL_PRIORITY
    },
    fields: [
      {
        internalField: "companyName",
        externalField: "companyName",
        priorityOrder: INTERNAL_PRIORITY
      },
      {
        internalField: "email",
        externalField: "email",
        priorityOrder: MARKETING_PRIORITY
      },
      {
        internalField: "sourceChannel",
        externalField: "sourceChannel",
        priorityOrder: MARKETING_PRIORITY
      },
      {
        internalField: "leadStatus",
        externalField: "leadStatus",
        priorityOrder: INTERNAL_PRIORITY
      },
      {
        internalField: "accountId",
        externalField: "accountId",
        priorityOrder: INTERNAL_PRIORITY,
        highRisk: true
      },
      {
        internalField: "ownerId",
        externalField: "owner",
        aliases: ["ownerId"],
        priorityOrder: INTERNAL_PRIORITY,
        highRisk: true
      }
    ]
  },
  {
    objectType: "Account",
    sourceOfTruth: {
      objectType: "Account",
      primarySourceSystem: "salesforce",
      priorityOrder: SALES_PRIORITY
    },
    fields: [
      {
        internalField: "name",
        externalField: "accountName",
        aliases: ["name"],
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "domain",
        externalField: "domain",
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "industry",
        externalField: "industry",
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "website",
        externalField: "website",
        priorityOrder: SALES_PRIORITY
      }
    ]
  },
  {
    objectType: "Contact",
    sourceOfTruth: {
      objectType: "Contact",
      primarySourceSystem: "salesforce",
      priorityOrder: SALES_PRIORITY
    },
    fields: [
      {
        internalField: "fullName",
        externalField: "contactName",
        aliases: ["fullName"],
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "email",
        externalField: "email",
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "phone",
        externalField: "phone",
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "accountId",
        externalField: "accountId",
        priorityOrder: SALES_PRIORITY,
        highRisk: true
      }
    ]
  },
  {
    objectType: "SQL",
    sourceOfTruth: {
      objectType: "SQL",
      primarySourceSystem: "internal",
      priorityOrder: INTERNAL_PRIORITY
    },
    fields: [
      {
        internalField: "sqlReviewStatus",
        externalField: "sqlReviewStatus",
        priorityOrder: INTERNAL_PRIORITY
      },
      {
        internalField: "needScenario",
        externalField: "needScenario",
        priorityOrder: INTERNAL_PRIORITY
      },
      {
        internalField: "latestInteractionSummary",
        externalField: "latestInteractionSummary",
        priorityOrder: INTERNAL_PRIORITY
      },
      {
        internalField: "accountId",
        externalField: "accountId",
        priorityOrder: INTERNAL_PRIORITY,
        highRisk: true
      }
    ]
  },
  {
    objectType: "Opportunity",
    sourceOfTruth: {
      objectType: "Opportunity",
      primarySourceSystem: "internal",
      priorityOrder: INTERNAL_PRIORITY
    },
    fields: [
      {
        internalField: "name",
        externalField: "opportunityName",
        aliases: ["name"],
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "expectedValue",
        externalField: "expectedValue",
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "expectedCloseDate",
        externalField: "expectedCloseDate",
        priorityOrder: SALES_PRIORITY
      },
      {
        internalField: "ownerId",
        externalField: "owner",
        aliases: ["ownerId"],
        priorityOrder: INTERNAL_PRIORITY,
        highRisk: true
      },
      {
        internalField: "accountId",
        externalField: "accountId",
        priorityOrder: INTERNAL_PRIORITY,
        highRisk: true
      },
      {
        internalField: "opportunityStage",
        externalField: "stage",
        aliases: ["opportunityStage"],
        priorityOrder: INTERNAL_PRIORITY,
        highRisk: true
      }
    ]
  }
] as const;

@Injectable()
export class FieldMappingService {
  private readonly configs = new Map<IntegrationObjectType, FieldMappingConfig>(
    FIELD_MAPPING_CONFIGS.map((config) => [config.objectType, config])
  );

  private readonly records = new Map<string, IntegrationRecordState>();

  constructor(
    @Inject(ConflictResolverService)
    private readonly conflictResolverService: ConflictResolverService
  ) {}

  getSourceOfTruth(objectType: IntegrationObjectType): SourceOfTruthConfig {
    const config = this.getConfig(objectType);
    return {
      ...config.sourceOfTruth,
      priorityOrder: [...config.sourceOfTruth.priorityOrder]
    };
  }

  getFieldMappings(objectType: IntegrationObjectType): FieldMappingRule[] {
    return this.getConfig(objectType).fields.map((rule) => ({
      ...rule,
      aliases: rule.aliases ? [...rule.aliases] : undefined,
      priorityOrder: [...rule.priorityOrder]
    }));
  }

  registerRecord(input: RegisterRecordInput) {
    const now = new Date().toISOString();
    const record: IntegrationRecordState = {
      objectType: input.objectType,
      recordId: input.recordId,
      values: { ...input.values },
      fieldSources: Object.fromEntries(
        Object.keys(input.values).map((field) => [field, input.sourceSystem])
      ),
      createdAt: now,
      updatedAt: now
    };

    this.records.set(this.getRecordKey(input.objectType, input.recordId), record);
    return this.cloneRecord(record);
  }

  getRecord(objectType: IntegrationObjectType, recordId: string) {
    return this.cloneRecord(this.getStoredRecord(objectType, recordId));
  }

  syncRecord(input: SyncRecordInput): SyncRecordResult {
    const config = this.getConfig(input.objectType);
    const record = this.getStoredRecord(input.objectType, input.recordId);
    const appliedFields: string[] = [];
    const skippedFields: string[] = [];
    const conflictsQueued = [];

    for (const [incomingField, incomingValue] of Object.entries(input.changes)) {
      const rule = this.findRule(config, incomingField);
      if (!rule) {
        skippedFields.push(incomingField);
        continue;
      }

      const internalField = rule.internalField;
      const currentValue = record.values[internalField];

      if (this.valuesEqual(currentValue, incomingValue)) {
        continue;
      }

      if (rule.highRisk && currentValue !== undefined) {
        conflictsQueued.push(
          this.conflictResolverService.queueConflict({
            objectType: input.objectType,
            recordId: input.recordId,
            fieldName: internalField,
            sourceSystem: input.sourceSystem,
            direction: input.direction,
            reason: `High-risk field ${internalField} changed during ${input.direction} sync from ${input.sourceSystem}`,
            currentValue,
            incomingValue
          })
        );
        continue;
      }

      const currentSource =
        record.fieldSources[internalField] ?? config.sourceOfTruth.primarySourceSystem;

      if (this.isHigherPriority(rule.priorityOrder, input.sourceSystem, currentSource)) {
        record.values[internalField] = incomingValue;
        record.fieldSources[internalField] = input.sourceSystem;
        appliedFields.push(internalField);
        continue;
      }

      skippedFields.push(internalField);
    }

    record.updatedAt = new Date().toISOString();

    return {
      record: this.cloneRecord(record),
      appliedFields,
      skippedFields,
      conflictsQueued
    };
  }

  resolveConflict(conflictId: string, input: ResolveConflictInput): ResolveConflictResult {
    const conflict = this.conflictResolverService.getConflict(conflictId);
    const record = this.getStoredRecord(conflict.objectType, conflict.recordId);
    const sourceOfTruth = this.getSourceOfTruth(conflict.objectType);

    record.values[conflict.fieldName] = input.finalWriteValue;
    record.fieldSources[conflict.fieldName] = sourceOfTruth.primarySourceSystem;
    record.updatedAt = new Date().toISOString();

    const resolvedConflict = this.conflictResolverService.markResolved(conflictId, {
      arbiter: input.resolvedBy,
      finalWriteValue: input.finalWriteValue
    });

    return {
      record: this.cloneRecord(record),
      conflict: resolvedConflict
    };
  }

  private getConfig(objectType: IntegrationObjectType) {
    const config = this.configs.get(objectType);
    if (!config) {
      throw new NotFoundException(`Field mapping config for ${objectType} not found`);
    }

    return config;
  }

  private getStoredRecord(objectType: IntegrationObjectType, recordId: string) {
    const record = this.records.get(this.getRecordKey(objectType, recordId));
    if (!record) {
      throw new NotFoundException(`${objectType} ${recordId} not found in sync state`);
    }

    return record;
  }

  private getRecordKey(objectType: IntegrationObjectType, recordId: string) {
    return `${objectType}:${recordId}`;
  }

  private findRule(config: FieldMappingConfig, incomingField: string) {
    return config.fields.find(
      (rule) =>
        rule.internalField === incomingField ||
        rule.externalField === incomingField ||
        rule.aliases?.includes(incomingField)
    );
  }

  private isHigherPriority(
    priorityOrder: readonly IntegrationSourceSystem[],
    incomingSource: IntegrationSourceSystem,
    currentSource: IntegrationSourceSystem
  ) {
    return this.getPriorityRank(priorityOrder, incomingSource) <= this.getPriorityRank(priorityOrder, currentSource);
  }

  private getPriorityRank(
    priorityOrder: readonly IntegrationSourceSystem[],
    sourceSystem: IntegrationSourceSystem
  ) {
    const rank = priorityOrder.indexOf(sourceSystem);
    return rank === -1 ? Number.MAX_SAFE_INTEGER : rank;
  }

  private valuesEqual(left: unknown, right: unknown) {
    return JSON.stringify(left) === JSON.stringify(right);
  }

  private cloneRecord(record: IntegrationRecordState): IntegrationRecordState {
    return {
      ...record,
      values: { ...record.values },
      fieldSources: { ...record.fieldSources }
    };
  }
}
