import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ContactGraphService } from "../contact-graph/contact-graph.service.js";
import { LeadService } from "../lead/lead.service.js";
import type { AccountSummaryQueryResult } from "./account-summary.query.js";
import {
  getAccountBase,
  getAccountOpportunities,
  getAccountSqlRecords,
  getAccountTimeline
} from "./account-summary.query.js";

@Injectable()
export class Account360Service {
  constructor(
    @Inject(LeadService) private readonly leadService: LeadService,
    @Inject(ContactGraphService) private readonly contactGraphService: ContactGraphService
  ) {}

  getAccount360(accountId: string, scope = "global"): AccountSummaryQueryResult {
    const account = getAccountBase(accountId);
    if (!account) {
      throw new NotFoundException(`Account ${accountId} not found`);
    }

    const leads = this.leadService.listByCompanyName(account.name);
    const graph = this.contactGraphService.getGraph(accountId, "QUALIFIED");
    const sqlRecords = getAccountSqlRecords(accountId);
    const opportunities = getAccountOpportunities(accountId);
    const timeline = getAccountTimeline(accountId);
    const restricted = scope === "self";

    return {
      account,
      leads: leads.map((lead) => ({
        id: lead.id,
        fullName: lead.fullName ?? undefined,
        companyName: lead.companyName,
        leadStatus: lead.leadStatus,
        leadScore: lead.leadScore
      })),
      contacts: restricted
        ? []
        : graph.nodes.map((node) => ({
            id: node.id,
            fullName: node.label,
            roleLabel: node.roleLabel,
            email: `${node.id}@masked.local`
          })),
      sqlRecords: restricted ? [] : sqlRecords,
      opportunities: restricted ? [] : opportunities,
      recentInteractions: timeline.slice(-2),
      timeline,
      coverageGaps: graph.missingRoles,
      riskSignals: restricted
        ? ["当前视图已按 scope=self 过滤"]
        : ["只有 1 位关键联系人", "商机仍处于 QUALIFIED 初期阶段"],
      requiredRolesCovered: graph.coverage,
      contactGraphVersion: graph.graphVersion,
      contactGraphUpdatedAt: graph.updatedAt,
      defaultAccountPageUrl: `http://localhost:5173/accounts/${accountId}`
    } satisfies AccountSummaryQueryResult;
  }
}
