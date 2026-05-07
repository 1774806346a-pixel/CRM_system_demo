import { Inject, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { CsvMapperService } from "../csv-mapper.service.js";
import {
  LEAD_FIELD_ALIASES,
  OPPORTUNITY_FIELD_ALIASES,
  type ImportedLead,
  type ImportedOpportunitySummary,
  type MigrationIssue,
  type OverallSummary,
  type SummaryBucket
} from "../migration.types.js";
import { LEAD_STATUS, OPPORTUNITY_STAGE } from "../../shared/funnel-definition.js";

interface ImportLeadsInput {
  runId: string;
  leadsCsv?: string;
  opportunitiesCsv?: string;
  ownerDirectory: string[];
  accountCandidates: Set<string>;
  overall: OverallSummary;
}

export interface ImportLeadsResult {
  mappings: {
    leads: Record<string, string>;
    opportunities: Record<string, string>;
  };
  summary: {
    leads: SummaryBucket;
    opportunities: SummaryBucket;
  };
  manualReview: MigrationIssue[];
  staged: {
    leads: ImportedLead[];
    opportunities: ImportedOpportunitySummary[];
  };
}

@Injectable()
export class ImportLeadsJob {
  constructor(@Inject(CsvMapperService) private readonly mapper: CsvMapperService) {}

  execute(input: ImportLeadsInput): ImportLeadsResult {
    const manualReview: MigrationIssue[] = [];
    const leads = this.importLeads(input, manualReview);
    const opportunities = this.importOpportunities(input, manualReview);

    return {
      mappings: {
        leads: leads.mapping,
        opportunities: opportunities.mapping
      },
      summary: {
        leads: leads.summary,
        opportunities: opportunities.summary
      },
      manualReview,
      staged: {
        leads: leads.staged,
        opportunities: opportunities.staged
      }
    };
  }

  private importLeads(input: ImportLeadsInput, manualReview: MigrationIssue[]) {
    const parsed = this.mapper.parseCsv(input.leadsCsv);
    const mapping = this.mapper.resolveFieldMapping(parsed.headers, LEAD_FIELD_ALIASES);
    const summary = this.mapper.emptySummaryBucket();
    const staged: ImportedLead[] = [];

    summary.received = parsed.rows.length;

    for (const [index, row] of parsed.rows.entries()) {
      const rowNumber = index + 2;
      const record = this.mapper.rowToMappedRecord(row, parsed.headers, mapping);
      const leadStatus = this.mapper.cleanValue(record.leadStatus).toUpperCase();
      const validDate = this.mapper.cleanValue(record.createdDate);

      if (!this.mapper.isValidLead(record.isValid, leadStatus)) {
        summary.skipped += 1;
        continue;
      }

      if (!this.mapper.isWithinLastTwelveMonths(validDate)) {
        summary.skipped += 1;
        continue;
      }

      summary.eligible += 1;
      const accountKey = this.mapper.normalizeKey(record.companyName);
      const ownerId = this.mapper.cleanValue(record.ownerId);

      if (!accountKey || !input.accountCandidates.has(accountKey)) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "ACCOUNT_NOT_FOUND",
          entityType: "lead",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: `Lead row cannot be linked because company ${this.mapper.cleanValue(record.companyName) || "(blank)"} is outside the pilot account scope.`,
          suggestedAction: "Fix the company mapping or import the account first.",
          sourceValue: this.mapper.cleanValue(record.companyName) || undefined
        });
        continue;
      }

      if (!ownerId) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "OWNER_MISSING",
          entityType: "lead",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: "Lead owner is required for valid pilot leads.",
          suggestedAction: "Assign an owner before committing the batch.",
          sourceValue: this.mapper.cleanValue(record.email) || undefined
        });
        continue;
      }

      if (input.ownerDirectory.length > 0 && !input.ownerDirectory.includes(ownerId)) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "OWNER_UNKNOWN",
          entityType: "lead",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: `Lead owner ${ownerId} is not in the supplied owner directory.`,
          suggestedAction: "Correct the owner id or update the owner directory for the pilot.",
          sourceValue: ownerId
        });
        continue;
      }

      if (leadStatus && !LEAD_STATUS.includes(leadStatus as (typeof LEAD_STATUS)[number])) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "INVALID_LEAD_STATUS",
          entityType: "lead",
          severity: "warning",
          manualReview: true,
          rowNumber,
          message: `Lead status ${leadStatus} is not part of the current funnel definition and will be preserved as-is for review.`,
          suggestedAction: "Confirm whether the historical status should be remapped before production migration.",
          sourceValue: leadStatus
        });
      }

      staged.push({
        id: randomUUID(),
        importRunId: input.runId,
        accountKey,
        firstName: this.mapper.cleanValue(record.firstName) || undefined,
        lastName: this.mapper.cleanValue(record.lastName) || undefined,
        email: this.mapper.cleanValue(record.email) || undefined,
        ownerId,
        leadStatus: leadStatus || "NEW",
        leadScore: this.mapper.parseNumber(record.leadScore) ?? 0,
        sourceFingerprint: this.mapper.cleanValue(record.sourceFingerprint) || randomUUID(),
        legacyId: this.mapper.cleanValue(record.legacyId) || undefined,
        createdDate: validDate || undefined
      });
    }

    summary.created = staged.length;
    return {
      mapping,
      summary,
      staged
    };
  }

  private importOpportunities(input: ImportLeadsInput, manualReview: MigrationIssue[]) {
    const parsed = this.mapper.parseCsv(input.opportunitiesCsv);
    const mapping = this.mapper.resolveFieldMapping(parsed.headers, OPPORTUNITY_FIELD_ALIASES);
    const summary = this.mapper.emptySummaryBucket();
    const staged: ImportedOpportunitySummary[] = [];

    summary.received = parsed.rows.length;

    for (const [index, row] of parsed.rows.entries()) {
      const rowNumber = index + 2;
      const record = this.mapper.rowToMappedRecord(row, parsed.headers, mapping);
      const accountKey = this.mapper.normalizeKey(record.accountName);
      const ownerId = this.mapper.cleanValue(record.ownerId);
      const stage = this.mapper.cleanValue(record.stage).toUpperCase();
      const blockingCountBefore = input.overall.blockingIssues;

      summary.eligible += 1;

      if (!accountKey || !input.accountCandidates.has(accountKey)) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "ACCOUNT_NOT_FOUND",
          entityType: "opportunity",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: `Opportunity row cannot be linked because account ${this.mapper.cleanValue(record.accountName) || "(blank)"} is outside the pilot scope.`,
          suggestedAction: "Correct the account name or import the account first.",
          sourceValue: this.mapper.cleanValue(record.accountName) || undefined
        });
      }

      if (!ownerId) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "OWNER_MISSING",
          entityType: "opportunity",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: "Opportunity owner is required for key opportunity summaries.",
          suggestedAction: "Assign an opportunity owner before commit.",
          sourceValue: this.mapper.cleanValue(record.name) || undefined
        });
      }

      if (ownerId && input.ownerDirectory.length > 0 && !input.ownerDirectory.includes(ownerId)) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "OWNER_UNKNOWN",
          entityType: "opportunity",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: `Opportunity owner ${ownerId} is not in the supplied owner directory.`,
          suggestedAction: "Correct the owner id or extend the pilot owner directory list.",
          sourceValue: ownerId
        });
      }

      if (!OPPORTUNITY_STAGE.includes(stage as (typeof OPPORTUNITY_STAGE)[number])) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "INVALID_STAGE",
          entityType: "opportunity",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: `Opportunity stage ${stage || "(blank)"} is not allowed by the current funnel definition.`,
          suggestedAction: `Remap the stage to one of: ${OPPORTUNITY_STAGE.join(", ")}.`,
          sourceValue: stage || undefined
        });
      }

      if (input.overall.blockingIssues > blockingCountBefore) {
        continue;
      }

      staged.push({
        id: randomUUID(),
        importRunId: input.runId,
        accountKey,
        name: this.mapper.cleanValue(record.name) || "Historical opportunity",
        ownerId,
        stage,
        amount: this.mapper.parseNumber(record.amount) ?? undefined,
        closeDate: this.mapper.cleanValue(record.closeDate) || undefined,
        keySummary: this.mapper.cleanValue(record.keySummary) || undefined,
        legacyId: this.mapper.cleanValue(record.legacyId) || undefined
      });
    }

    summary.created = staged.length;
    return {
      mapping,
      summary,
      staged
    };
  }
}
