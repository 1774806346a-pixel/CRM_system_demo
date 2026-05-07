import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { attachAuditMetadata } from "../audit/audit.utils.js";
import { IamService } from "../iam/iam.service.js";
import { SqlReviewService } from "../sql-review/sql-review.service.js";
import { OpportunityStageMachine } from "./stage-machine.js";

interface OpportunityRecord {
  id: string;
  sqlId: string;
  name: string;
  ownerId: string;
  ownerTeamId: string | null;
  expectedValue?: number;
  expectedCloseDate?: string;
  opportunityStage: "QUALIFIED" | "DISCOVERY" | "PROPOSAL" | "NEGOTIATION" | "WON" | "LOST";
  probability: number;
  lossReason?: string;
  winReason?: string;
  version: number;
}

@Injectable()
export class OpportunityService {
  private readonly opportunities = new Map<string, OpportunityRecord>();

  constructor(
    @Inject(SqlReviewService) private readonly sqlReviewService: SqlReviewService,
    @Inject(OpportunityStageMachine) private readonly stageMachine: OpportunityStageMachine,
    @Inject(IamService) private readonly iamService: IamService
  ) {}

  create(input: {
    sqlId: string;
    name: string;
    ownerId: string;
    expectedValue?: number;
    expectedCloseDate?: string;
  }) {
    this.sqlReviewService.ensureOpportunityCreationAllowed(input.sqlId);

    const record: OpportunityRecord = {
      id: randomUUID(),
      sqlId: input.sqlId,
      name: input.name,
      ownerId: input.ownerId,
      ownerTeamId: this.iamService.getActorById(input.ownerId)?.teamId ?? null,
      expectedValue: input.expectedValue,
      expectedCloseDate: input.expectedCloseDate,
      opportunityStage: "QUALIFIED",
      probability: 10,
      version: 1
    };

    this.opportunities.set(record.id, record);
    return attachAuditMetadata(record, {
      resourceId: record.id,
      before: null,
      after: record
    });
  }

  updateStage(
    id: string,
    nextStage: OpportunityRecord["opportunityStage"],
    reason?: string,
    expectedVersion?: number
  ) {
    const record = this.opportunities.get(id);
    if (!record) {
      throw new NotFoundException(`Opportunity ${id} not found`);
    }

    const before = { ...record };

    if (expectedVersion != null && expectedVersion !== record.version) {
      throw new ConflictException("Version conflict");
    }

    this.stageMachine.assertTransition(record.opportunityStage, nextStage);
    record.opportunityStage = nextStage;
    if (nextStage === "LOST") {
      record.lossReason = reason;
    }
    if (nextStage === "WON") {
      record.winReason = reason;
    }
    record.version += 1;
    return attachAuditMetadata(record, {
      resourceId: record.id,
      before,
      after: record
    });
  }

  getAccessContext(id: string) {
    const record = this.opportunities.get(id);
    if (!record) {
      throw new NotFoundException(`Opportunity ${id} not found`);
    }

    return {
      resourceType: "opportunity" as const,
      resourceId: record.id,
      ownerId: record.ownerId,
      teamId: record.ownerTeamId
    };
  }
}
