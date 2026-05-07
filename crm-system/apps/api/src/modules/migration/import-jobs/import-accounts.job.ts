import { Inject, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { CsvMapperService } from "../csv-mapper.service.js";
import {
  ACCOUNT_FIELD_ALIASES,
  CONTACT_FIELD_ALIASES,
  type ImportedAccount,
  type ImportedContact,
  type MigrationIssue,
  type OverallSummary,
  type SummaryBucket
} from "../migration.types.js";

interface ImportAccountsInput {
  runId: string;
  accountsCsv?: string;
  contactsCsv?: string;
  ownerDirectory: string[];
  existingAccountsByKey: Map<string, ImportedAccount>;
  overall: OverallSummary;
}

export interface ImportAccountsResult {
  mappings: {
    accounts: Record<string, string>;
    contacts: Record<string, string>;
  };
  summary: {
    accounts: SummaryBucket;
    contacts: SummaryBucket;
  };
  manualReview: MigrationIssue[];
  staged: {
    accounts: ImportedAccount[];
    contacts: ImportedContact[];
  };
  accountCandidates: Set<string>;
}

@Injectable()
export class ImportAccountsJob {
  constructor(@Inject(CsvMapperService) private readonly mapper: CsvMapperService) {}

  execute(input: ImportAccountsInput): ImportAccountsResult {
    const manualReview: MigrationIssue[] = [];
    const accounts = this.importAccounts(input, manualReview);
    const contacts = this.importContacts(input, manualReview, accounts.accountCandidates);

    return {
      mappings: {
        accounts: accounts.mapping,
        contacts: contacts.mapping
      },
      summary: {
        accounts: accounts.summary,
        contacts: contacts.summary
      },
      manualReview,
      staged: {
        accounts: accounts.staged,
        contacts: contacts.staged
      },
      accountCandidates: accounts.accountCandidates
    };
  }

  private importAccounts(input: ImportAccountsInput, manualReview: MigrationIssue[]) {
    const parsed = this.mapper.parseCsv(input.accountsCsv);
    const mapping = this.mapper.resolveFieldMapping(parsed.headers, ACCOUNT_FIELD_ALIASES);
    const summary = this.mapper.emptySummaryBucket();
    const staged: ImportedAccount[] = [];
    const accountCandidates = new Set<string>(input.existingAccountsByKey.keys());
    const accountSeenRows = new Map<string, number>();

    summary.received = parsed.rows.length;

    for (const [index, row] of parsed.rows.entries()) {
      const rowNumber = index + 2;
      const record = this.mapper.rowToMappedRecord(row, parsed.headers, mapping);

      if (!this.mapper.isActiveRecord(record.status)) {
        summary.skipped += 1;
        continue;
      }

      summary.eligible += 1;
      const accountName = this.mapper.cleanValue(record.accountName);
      const ownerId = this.mapper.cleanValue(record.ownerId);
      const normalizedName = this.mapper.normalizeKey(accountName);

      if (!accountName) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "ACCOUNT_NAME_MISSING",
          entityType: "account",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: "Account name is required for active account imports.",
          suggestedAction: "Populate the account name and rerun the pilot import."
        });
        continue;
      }

      if (!ownerId) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "OWNER_MISSING",
          entityType: "account",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: `Account ${accountName} is missing an owner assignment.`,
          suggestedAction: "Assign a CRM owner before committing the batch.",
          sourceValue: accountName
        });
        continue;
      }

      if (input.ownerDirectory.length > 0 && !input.ownerDirectory.includes(ownerId)) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "OWNER_UNKNOWN",
          entityType: "account",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: `Account ${accountName} references owner ${ownerId}, which is not in the supplied owner directory.`,
          suggestedAction: "Correct the owner id or extend the pilot owner directory list.",
          sourceValue: ownerId
        });
        continue;
      }

      const firstSeenRow = accountSeenRows.get(normalizedName);
      if (firstSeenRow != null || input.existingAccountsByKey.has(normalizedName)) {
        summary.duplicates += 1;
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "DUPLICATE_ACCOUNT",
          entityType: "account",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message:
            firstSeenRow != null
              ? `Account ${accountName} duplicates another account row in this batch.`
              : `Account ${accountName} already exists in the committed pilot import store.`,
          suggestedAction:
            firstSeenRow != null
              ? `Merge row ${rowNumber} with the earlier account row ${firstSeenRow}.`
              : "Merge with the existing account record or remove the duplicate row.",
          sourceValue: accountName
        });
        continue;
      }

      accountSeenRows.set(normalizedName, rowNumber);
      accountCandidates.add(normalizedName);
      staged.push({
        id: randomUUID(),
        importRunId: input.runId,
        legacyId: this.mapper.cleanValue(record.legacyId) || undefined,
        accountName,
        normalizedName,
        domain: this.mapper.cleanValue(record.domain) || undefined,
        ownerId,
        status: this.mapper.cleanValue(record.status) || "active",
        tier: this.mapper.cleanValue(record.tier) || undefined,
        industry: this.mapper.cleanValue(record.industry) || undefined,
        region: this.mapper.cleanValue(record.region) || undefined
      });
    }

    summary.created = staged.length;
    return {
      mapping,
      summary,
      staged,
      accountCandidates
    };
  }

  private importContacts(
    input: ImportAccountsInput,
    manualReview: MigrationIssue[],
    accountCandidates: Set<string>
  ) {
    const parsed = this.mapper.parseCsv(input.contactsCsv);
    const mapping = this.mapper.resolveFieldMapping(parsed.headers, CONTACT_FIELD_ALIASES);
    const summary = this.mapper.emptySummaryBucket();
    const staged: ImportedContact[] = [];

    summary.received = parsed.rows.length;

    for (const [index, row] of parsed.rows.entries()) {
      const rowNumber = index + 2;
      const record = this.mapper.rowToMappedRecord(row, parsed.headers, mapping);

      if (!this.mapper.isActiveRecord(record.status)) {
        summary.skipped += 1;
        continue;
      }

      summary.eligible += 1;
      const accountKey = this.mapper.normalizeKey(record.accountName);
      if (!accountKey || !accountCandidates.has(accountKey)) {
        this.mapper.pushIssue(manualReview, summary, input.overall, {
          code: "ACCOUNT_NOT_FOUND",
          entityType: "contact",
          severity: "blocking",
          manualReview: true,
          rowNumber,
          message: `Contact row cannot be linked because account ${this.mapper.cleanValue(record.accountName) || "(blank)"} is not available in the pilot scope.`,
          suggestedAction: "Import the account first or correct the account name mapping.",
          sourceValue: this.mapper.cleanValue(record.accountName) || undefined
        });
        continue;
      }

      staged.push({
        id: randomUUID(),
        importRunId: input.runId,
        accountKey,
        fullName: this.mapper.cleanValue(record.fullName) || undefined,
        email: this.mapper.cleanValue(record.email) || undefined,
        status: this.mapper.cleanValue(record.status) || "active",
        role: this.mapper.cleanValue(record.role) || undefined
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
