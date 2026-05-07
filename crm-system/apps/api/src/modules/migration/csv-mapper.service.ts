import { Injectable } from "@nestjs/common";
import type { MigrationIssue, OverallSummary, ParsedCsv, SummaryBucket } from "./migration.types.js";

@Injectable()
export class CsvMapperService {
  parseCsv(csv?: string): ParsedCsv {
    if (!csv?.trim()) {
      return {
        headers: [],
        rows: []
      };
    }

    const rows = this.splitCsvRows(csv.trim());
    if (rows.length === 0) {
      return {
        headers: [],
        rows: []
      };
    }

    const headers = this.splitCsvColumns(rows[0]).map((header) => header.trim());
    const dataRows = rows
      .slice(1)
      .map((row) => this.splitCsvColumns(row))
      .filter((row) => row.some((cell) => cell.trim().length > 0));

    return {
      headers,
      rows: dataRows
    };
  }

  resolveFieldMapping<T extends Record<string, readonly string[]>>(headers: string[], aliases: T) {
    const normalizedHeaders = new Map(headers.map((header) => [this.normalizeKey(header), header]));
    const mapping: Record<string, string> = {};

    for (const [field, fieldAliases] of Object.entries(aliases)) {
      const matched = fieldAliases.find((alias) => normalizedHeaders.has(this.normalizeKey(alias)));
      if (matched) {
        mapping[field] = normalizedHeaders.get(this.normalizeKey(matched))!;
      }
    }

    return mapping;
  }

  rowToMappedRecord(row: string[], headers: string[], mapping: Record<string, string>) {
    const rowData = Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""]));
    return Object.fromEntries(
      Object.entries(mapping).map(([field, header]) => [field, rowData[header]])
    ) as Record<string, string>;
  }

  emptySummaryBucket(): SummaryBucket {
    return {
      received: 0,
      eligible: 0,
      created: 0,
      skipped: 0,
      duplicates: 0,
      manualReview: 0
    };
  }

  pushIssue(
    issues: MigrationIssue[],
    bucket: SummaryBucket,
    overall: OverallSummary,
    issue: MigrationIssue
  ) {
    issues.push(issue);
    bucket.manualReview += 1;
    if (issue.severity === "blocking") {
      overall.blockingIssues += 1;
      return;
    }

    overall.warnings += 1;
  }

  normalizeKey(value?: string) {
    return this.cleanValue(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  cleanValue(value?: string) {
    return (value ?? "").trim();
  }

  isActiveRecord(status?: string) {
    const normalizedStatus = this.normalizeKey(status);
    if (!normalizedStatus) {
      return true;
    }

    return ["active", "true", "current", "open"].includes(normalizedStatus);
  }

  isValidLead(validFlag?: string, leadStatus?: string) {
    const normalizedValidFlag = this.normalizeKey(validFlag);
    if (["false", "no", "invalid", "0"].includes(normalizedValidFlag)) {
      return false;
    }

    return leadStatus !== "DISCARDED";
  }

  isWithinLastTwelveMonths(value?: string, referenceDate = new Date()) {
    const cleaned = this.cleanValue(value);
    if (!cleaned) {
      return true;
    }

    const createdAt = new Date(cleaned);
    if (Number.isNaN(createdAt.getTime())) {
      return false;
    }

    const cutoff = new Date(referenceDate);
    cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);

    return createdAt >= cutoff && createdAt <= referenceDate;
  }

  parseNumber(value?: string) {
    const normalized = this.cleanValue(value).replace(/,/g, "");
    if (!normalized) {
      return null;
    }

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private splitCsvRows(csv: string) {
    const rows: string[] = [];
    let current = "";
    let insideQuotes = false;

    for (let index = 0; index < csv.length; index += 1) {
      const char = csv[index];
      const nextChar = csv[index + 1];

      if (char === "\"") {
        if (insideQuotes && nextChar === "\"") {
          current += "\"";
          index += 1;
          continue;
        }

        insideQuotes = !insideQuotes;
        continue;
      }

      if (!insideQuotes && (char === "\n" || char === "\r")) {
        if (char === "\r" && nextChar === "\n") {
          index += 1;
        }
        rows.push(current);
        current = "";
        continue;
      }

      current += char;
    }

    if (current.length > 0) {
      rows.push(current);
    }

    return rows;
  }

  private splitCsvColumns(row: string) {
    const cells: string[] = [];
    let current = "";
    let insideQuotes = false;

    for (let index = 0; index < row.length; index += 1) {
      const char = row[index];
      const nextChar = row[index + 1];

      if (char === "\"") {
        if (insideQuotes && nextChar === "\"") {
          current += "\"";
          index += 1;
          continue;
        }

        insideQuotes = !insideQuotes;
        continue;
      }

      if (!insideQuotes && char === ",") {
        cells.push(current.trim());
        current = "";
        continue;
      }

      current += char;
    }

    cells.push(current.trim());
    return cells;
  }
}
