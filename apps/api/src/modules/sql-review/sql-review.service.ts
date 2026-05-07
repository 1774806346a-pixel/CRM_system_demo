import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { SQL_REVIEW_SLA_HOURS } from "../shared/funnel-definition.js";
import type { ResubmitSqlDto, ReviewSqlDto, SubmitSqlDto } from "./dto/review-sql.dto.js";

interface SqlReviewRecord {
  id: string;
  sqlReviewStatus: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  needScenario: string;
  keyRoles: string;
  timeWindow: string;
  constraints: string;
  latestInteractionSummary: string;
  sourceLeadId?: string;
  createdAt: string;
  slaDeadlineAt: string;
  slaStatus: "WITHIN_SLA" | "OVERDUE";
  rejectionReason?: string;
}

@Injectable()
export class SqlReviewService {
  private readonly records = new Map<string, SqlReviewRecord>();
  private readonly followUpTasks: Array<{ sqlId: string; queueName: string; queuedAt: string }> = [];

  submit(input: SubmitSqlDto) {
    const requiredFields: Array<keyof SubmitSqlDto> = [
      "needScenario",
      "keyRoles",
      "timeWindow",
      "constraints",
      "latestInteractionSummary"
    ];

    for (const field of requiredFields) {
      if (!input[field]) {
        throw new BadRequestException(`${field} is required`);
      }
    }

    const record: SqlReviewRecord = {
      id: randomUUID(),
      sqlReviewStatus: "PENDING_REVIEW",
      createdAt: new Date().toISOString(),
      slaDeadlineAt: new Date(Date.now() + SQL_REVIEW_SLA_HOURS * 60 * 60 * 1000).toISOString(),
      slaStatus: "WITHIN_SLA",
      ...input
    };

    this.records.set(record.id, record);

    return {
      ...record,
      slaHours: SQL_REVIEW_SLA_HOURS
    };
  }

  review(id: string, input: ReviewSqlDto) {
    const record = this.records.get(id);
    if (!record) {
      throw new NotFoundException(`SQL review ${id} not found`);
    }

    if (input.reviewerRole !== "SalesManager") {
      throw new BadRequestException("reviewerRole must be SalesManager");
    }

    if (input.status === "REJECTED" && !input.rejectionReason) {
      throw new BadRequestException("rejectionReason is required when status is REJECTED");
    }

    record.sqlReviewStatus = input.status;
    record.rejectionReason = input.rejectionReason;
    record.slaStatus = new Date(record.slaDeadlineAt).getTime() < Date.now() ? "OVERDUE" : "WITHIN_SLA";

    const followUpTask =
      input.status === "REJECTED"
        ? {
            sqlId: id,
            queueName: "sales-rework-queue",
            queuedAt: new Date().toISOString()
          }
        : null;

    if (followUpTask) {
      this.followUpTasks.push(followUpTask);
    }

    return {
      ...record,
      slaHours: SQL_REVIEW_SLA_HOURS,
      followUpTaskQueued: Boolean(followUpTask),
      salesQueueName: followUpTask?.queueName ?? null,
      opportunityCreationAllowed: record.sqlReviewStatus === "APPROVED"
    };
  }

  resubmit(id: string, input: ResubmitSqlDto) {
    const record = this.records.get(id);
    if (!record) {
      throw new NotFoundException(`SQL review ${id} not found`);
    }

    const requiredFields: Array<keyof SubmitSqlDto> = [
      "needScenario",
      "keyRoles",
      "timeWindow",
      "constraints",
      "latestInteractionSummary"
    ];

    for (const field of requiredFields) {
      if (!input[field]) {
        throw new BadRequestException(`${field} is required`);
      }
    }

    record.needScenario = input.needScenario;
    record.keyRoles = input.keyRoles;
    record.timeWindow = input.timeWindow;
    record.constraints = input.constraints;
    record.latestInteractionSummary = input.latestInteractionSummary;
    record.sourceLeadId = input.sourceLeadId;
    record.sqlReviewStatus = "PENDING_REVIEW";
    record.rejectionReason = undefined;
    record.slaDeadlineAt = new Date(Date.now() + SQL_REVIEW_SLA_HOURS * 60 * 60 * 1000).toISOString();
    record.slaStatus = "WITHIN_SLA";

    return {
      ...record,
      slaHours: SQL_REVIEW_SLA_HOURS
    };
  }

  getOpportunityEligibility(id: string) {
    const record = this.records.get(id);
    if (!record) {
      throw new NotFoundException(`SQL review ${id} not found`);
    }

    return {
      sqlId: id,
      allowed: record.sqlReviewStatus === "APPROVED",
      reason: record.sqlReviewStatus === "APPROVED" ? "SQL_APPROVED" : "SQL_NOT_APPROVED"
    };
  }

  getStatus(id: string) {
    const record = this.records.get(id);
    if (!record) {
      throw new NotFoundException(`SQL review ${id} not found`);
    }

    record.slaStatus = new Date(record.slaDeadlineAt).getTime() < Date.now() ? "OVERDUE" : "WITHIN_SLA";
    return record;
  }

  forceDeadlineForTest(id: string, deadline: string) {
    const record = this.records.get(id);
    if (!record) {
      throw new NotFoundException(`SQL review ${id} not found`);
    }

    record.slaDeadlineAt = deadline;
  }

  attachOutreachSignal(id: string, signal: "sent" | "opened" | "replied" | "booked") {
    const record = this.records.get(id);
    if (!record) {
      return null;
    }

    if (signal === "booked" && record.sqlReviewStatus === "PENDING_REVIEW") {
      record.latestInteractionSummary = `${record.latestInteractionSummary} | outreach:${signal}`;
    }

    return record;
  }

  ensureOpportunityCreationAllowed(id: string) {
    const record = this.records.get(id);
    if (!record) {
      throw new NotFoundException(`SQL review ${id} not found`);
    }

    if (record.sqlReviewStatus !== "APPROVED") {
      throw new ConflictException("Only SQL_APPROVED records can create opportunities");
    }

    return record;
  }
}
