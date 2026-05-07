import { Inject, Injectable } from "@nestjs/common";
import { getAccountAccessContext } from "../account/account-summary.query.js";
import { LeadService } from "../lead/lead.service.js";
import { OpportunityService } from "../opportunity/opportunity.service.js";
import { IamService } from "./iam.service.js";
import type { ScopeRequirement } from "./iam.decorators.js";
import type { IamRequest } from "./iam.request.js";
import type { ResourceAccessContext } from "./iam.types.js";

@Injectable()
export class ResourceAccessService {
  constructor(
    @Inject(IamService) private readonly iamService: IamService,
    @Inject(LeadService) private readonly leadService: LeadService,
    @Inject(OpportunityService) private readonly opportunityService: OpportunityService
  ) {}

  resolve(requirement: ScopeRequirement, request: IamRequest): ResourceAccessContext {
    if (requirement.resourceType === "lead" && requirement.lookup.kind === "param") {
      return this.leadService.getAccessContext(requirement.lookup.key ? request.params[requirement.lookup.key] : "");
    }

    if (requirement.resourceType === "account" && requirement.lookup.kind === "param") {
      return getAccountAccessContext(request.params[requirement.lookup.key]);
    }

    if (requirement.resourceType === "opportunity") {
      if (requirement.lookup.kind === "param") {
        return this.opportunityService.getAccessContext(request.params[requirement.lookup.key]);
      }

      const ownerId = String(request.body[requirement.lookup.key] ?? "");
      const owner = this.iamService.getActorById(ownerId);

      return {
        resourceType: "opportunity",
        resourceId: "pending",
        ownerId,
        teamId: owner?.teamId ?? null
      };
    }

    throw new Error(`Unsupported scope requirement for ${requirement.resourceType}`);
  }
}
