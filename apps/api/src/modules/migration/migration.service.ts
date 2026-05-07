import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { MigrationCsvFilesDto, RunMigrationDto } from "./dto/run-migration.dto.js";
import { CsvMapperService } from "./csv-mapper.service.js";
import { ImportAccountsJob } from "./import-jobs/import-accounts.job.js";
import { ImportLeadsJob } from "./import-jobs/import-leads.job.js";
import type {
  CommittedRunRecord,
  EntityKey,
  ImportedAccount,
  ImportedContact,
  ImportedLead,
  ImportedOpportunitySummary,
  MigrationEvaluation,
  MigrationReport
} from "./migration.types.js";

@Injectable()
export class MigrationService {
  private readonly accountsByKey = new Map<string, ImportedAccount>();
  private readonly contactsById = new Map<string, ImportedContact>();
  private readonly leadsById = new Map<string, ImportedLead>();
  private readonly opportunitiesById = new Map<string, ImportedOpportunitySummary>();
  private readonly committedRuns = new Map<string, CommittedRunRecord>();

  constructor(
    @Inject(CsvMapperService) private readonly csvMapper: CsvMapperService,
    @Inject(ImportAccountsJob) private readonly importAccountsJob: ImportAccountsJob,
    @Inject(ImportLeadsJob) private readonly importLeadsJob: ImportLeadsJob
  ) {}

  run(input: RunMigrationDto): MigrationReport {
    if (input.mode === "rollback") {
      return this.rollback(input.targetRunId);
    }

    const runId = randomUUID();
    const evaluation = this.evaluate(runId, input.files ?? {}, input.ownerDirectory ?? []);
    const hasBlockingIssues = evaluation.summary.overall.blockingIssues > 0;

    if (input.mode === "dry-run") {
      return {
        runId,
        mode: input.mode,
        status: hasBlockingIssues ? "BLOCKED" : "READY",
        applied: false,
        mappings: evaluation.mappings,
        summary: evaluation.summary,
        manualReview: evaluation.manualReview
      };
    }

    if (hasBlockingIssues) {
      return {
        runId,
        mode: input.mode,
        status: "BLOCKED",
        applied: false,
        mappings: evaluation.mappings,
        summary: evaluation.summary,
        manualReview: evaluation.manualReview
      };
    }

    this.commit(runId, evaluation);

    return {
      runId,
      mode: input.mode,
      status: "COMMITTED",
      applied: true,
      mappings: evaluation.mappings,
      summary: evaluation.summary,
      manualReview: evaluation.manualReview
    };
  }

  private rollback(targetRunId?: string): MigrationReport {
    if (!targetRunId) {
      throw new BadRequestException("targetRunId is required for rollback mode");
    }

    const committedRun = this.committedRuns.get(targetRunId);
    if (!committedRun) {
      throw new NotFoundException(`Import run ${targetRunId} not found`);
    }

    if (committedRun.rolledBackAt) {
      throw new ConflictException(`Import run ${targetRunId} has already been rolled back`);
    }

    for (const accountId of committedRun.createdIds.accounts) {
      const accountEntry = Array.from(this.accountsByKey.entries()).find(([, record]) => record.id === accountId);
      if (accountEntry) {
        this.accountsByKey.delete(accountEntry[0]);
      }
    }

    for (const contactId of committedRun.createdIds.contacts) {
      this.contactsById.delete(contactId);
    }

    for (const leadId of committedRun.createdIds.leads) {
      this.leadsById.delete(leadId);
    }

    for (const opportunityId of committedRun.createdIds.opportunities) {
      this.opportunitiesById.delete(opportunityId);
    }

    committedRun.rolledBackAt = new Date().toISOString();

    return {
      runId: randomUUID(),
      mode: "rollback",
      status: "ROLLED_BACK",
      applied: true,
      targetRunId,
      mappings: this.emptyMappings(),
      manualReview: [],
      summary: {
        accounts: this.csvMapper.emptySummaryBucket(),
        contacts: this.csvMapper.emptySummaryBucket(),
        leads: this.csvMapper.emptySummaryBucket(),
        opportunities: this.csvMapper.emptySummaryBucket(),
        overall: {
          blockingIssues: 0,
          warnings: 0,
          createdRecords: 0,
          rolledBackRecords:
            committedRun.createdIds.accounts.length +
            committedRun.createdIds.contacts.length +
            committedRun.createdIds.leads.length +
            committedRun.createdIds.opportunities.length
        }
      }
    };
  }

  private commit(runId: string, evaluation: MigrationEvaluation) {
    const createdIds: Record<EntityKey, string[]> = {
      accounts: [],
      contacts: [],
      leads: [],
      opportunities: []
    };

    for (const account of evaluation.staged.accounts) {
      this.accountsByKey.set(account.normalizedName, account);
      createdIds.accounts.push(account.id);
    }

    for (const contact of evaluation.staged.contacts) {
      this.contactsById.set(contact.id, contact);
      createdIds.contacts.push(contact.id);
    }

    for (const lead of evaluation.staged.leads) {
      this.leadsById.set(lead.id, lead);
      createdIds.leads.push(lead.id);
    }

    for (const opportunity of evaluation.staged.opportunities) {
      this.opportunitiesById.set(opportunity.id, opportunity);
      createdIds.opportunities.push(opportunity.id);
    }

    this.committedRuns.set(runId, {
      runId,
      committedAt: new Date().toISOString(),
      createdIds
    });
  }

  private evaluate(runId: string, files: MigrationCsvFilesDto, ownerDirectory: string[]): MigrationEvaluation {
    const overall = {
      blockingIssues: 0,
      warnings: 0,
      createdRecords: 0,
      rolledBackRecords: 0
    };

    const accountResult = this.importAccountsJob.execute({
      runId,
      accountsCsv: files.accountsCsv,
      contactsCsv: files.contactsCsv,
      ownerDirectory,
      existingAccountsByKey: this.accountsByKey,
      overall
    });

    const leadResult = this.importLeadsJob.execute({
      runId,
      leadsCsv: files.leadsCsv,
      opportunitiesCsv: files.opportunitiesCsv,
      ownerDirectory,
      accountCandidates: accountResult.accountCandidates,
      overall
    });

    const staged = {
      accounts: accountResult.staged.accounts,
      contacts: accountResult.staged.contacts,
      leads: leadResult.staged.leads,
      opportunities: leadResult.staged.opportunities
    };

    overall.createdRecords =
      staged.accounts.length + staged.contacts.length + staged.leads.length + staged.opportunities.length;

    return {
      mappings: {
        accounts: accountResult.mappings.accounts,
        contacts: accountResult.mappings.contacts,
        leads: leadResult.mappings.leads,
        opportunities: leadResult.mappings.opportunities
      },
      summary: {
        accounts: accountResult.summary.accounts,
        contacts: accountResult.summary.contacts,
        leads: leadResult.summary.leads,
        opportunities: leadResult.summary.opportunities,
        overall
      },
      manualReview: [...accountResult.manualReview, ...leadResult.manualReview],
      staged
    };
  }

  private emptyMappings(): Record<EntityKey, Record<string, string>> {
    return {
      accounts: {},
      contacts: {},
      leads: {},
      opportunities: {}
    };
  }
}
