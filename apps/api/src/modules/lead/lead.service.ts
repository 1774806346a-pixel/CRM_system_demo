import { BadRequestException, Inject, Injectable, OnModuleInit } from "@nestjs/common";
import { IcpFit as PrismaIcpFit, LeadStatus as PrismaLeadStatus, type Lead as PrismaLeadModel } from "@prisma/client";
import type { CreateLeadDto } from "./dto/create-lead.dto.js";
import type { LeadEntity, LeadIntakeEvent } from "./lead.entity.js";
import { LeadIntakeWorkflowService } from "./lead-intake-workflow.service.js";
import { normalizeLeadInput } from "./normalizers/lead-normalizer.js";
import { attachAuditMetadata } from "../audit/audit.utils.js";
import { LEAD_SCORE_THRESHOLD_MQL, type IcpFit } from "../shared/funnel-definition.js";
import { TenantQueryService } from "../tenant/tenant-query.service.js";
import { PrismaService } from "../database/prisma.service.js";

const DEDUP_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class LeadService implements OnModuleInit {
  private readonly leadsById = new Map<string, LeadEntity>();
  private readonly leadsByFingerprint = new Map<string, LeadEntity>();

  constructor(
    @Inject(LeadIntakeWorkflowService)
    private readonly leadIntakeWorkflow: LeadIntakeWorkflowService,
    @Inject(TenantQueryService)
    private readonly tenantQuery: TenantQueryService,
    @Inject(PrismaService)
    private readonly prisma: PrismaService
  ) {
    const demoLeads: LeadEntity[] = [
      {
        id: "lead_dev_001",
        tenantId: "tenant-dev",
        ownerId: "user_sdr_001",
        ownerTeamId: "team-revenue-alpha",
        accountId: "acct_dev_001",
        contactId: "contact_dev_001",
        firstName: "Li",
        lastName: "Wei",
        fullName: "Li Wei",
        email: "li.wei@acme.example.com",
        phone: "13800000000",
        emailDomain: "acme.example.com",
        companyName: "Acme Consulting",
        companyNormalizedName: "acme consulting",
        companyNameHash: "acme-consulting-hash",
        sourceFingerprint: "lead-fingerprint-001",
        jobTitle: "IT Director",
        sourceChannel: "content",
        sourceCampaign: "whitepaper-q2",
        leadScore: 82,
        icpFit: "A",
        leadStatus: "ROUTED",
        sourceSystem: "seed",
        sourceRecordId: "lead_dev_001",
        createdAt: new Date("2026-05-05T09:00:00.000Z"),
        updatedAt: new Date("2026-05-05T09:00:00.000Z"),
        deletedAt: null
      },
      {
        id: "lead_dev_002",
        tenantId: "tenant-dev",
        ownerId: "user_ae_001",
        ownerTeamId: "team-revenue-alpha",
        accountId: "acct_dev_001",
        contactId: null,
        firstName: "Chen",
        lastName: "Yu",
        fullName: "Chen Yu",
        email: "chen.yu@acme.example.com",
        phone: "13900000000",
        emailDomain: "acme.example.com",
        companyName: "Acme Consulting",
        companyNormalizedName: "acme consulting",
        companyNameHash: "acme-consulting-hash",
        sourceFingerprint: "lead-fingerprint-002",
        jobTitle: "Business Sponsor",
        sourceChannel: "content",
        sourceCampaign: "whitepaper-q2",
        leadScore: 64,
        icpFit: "B",
        leadStatus: "MQL",
        sourceSystem: "seed",
        sourceRecordId: "lead_dev_002",
        createdAt: new Date("2026-05-05T09:30:00.000Z"),
        updatedAt: new Date("2026-05-05T09:30:00.000Z"),
        deletedAt: null
      },
      {
        id: "lead_ext_001",
        tenantId: "tenant-dev",
        ownerId: "user_sdr_beta_001",
        ownerTeamId: "team-revenue-beta",
        accountId: "acct_ext_001",
        contactId: null,
        firstName: "Wang",
        lastName: "Lei",
        fullName: "Wang Lei",
        email: "wang.lei@fabrikam.example.com",
        phone: "13700000000",
        emailDomain: "fabrikam.example.com",
        companyName: "Fabrikam Energy",
        companyNormalizedName: "fabrikam energy",
        companyNameHash: "fabrikam-energy-hash",
        sourceFingerprint: "lead-fingerprint-003",
        jobTitle: "Operations Director",
        sourceChannel: "event",
        sourceCampaign: "summit-q2",
        leadScore: 71,
        icpFit: "A",
        leadStatus: "MQL",
        sourceSystem: "seed",
        sourceRecordId: "lead_ext_001",
        createdAt: new Date("2026-05-05T10:15:00.000Z"),
        updatedAt: new Date("2026-05-05T10:15:00.000Z"),
        deletedAt: null
      }
    ];

    for (const lead of demoLeads) {
      this.leadsById.set(lead.id, lead);
      this.leadsByFingerprint.set(this.tenantQuery.scopedKey(lead.sourceFingerprint, lead.tenantId), lead);
    }
  }

  async onModuleInit() {
    if (!this.isPersistenceEnabled()) {
      return;
    }

    const persistedLeads = await this.prisma.lead.findMany({
      where: {
        deletedAt: null
      }
    });

    for (const lead of persistedLeads) {
      this.cacheLead(this.toLeadEntity(lead));
    }
  }

  async create(input: CreateLeadDto, owner?: { id: string; teamId: string }) {
    let normalizedLead: LeadEntity;

    try {
      normalizedLead = normalizeLeadInput(input, this.tenantQuery.currentTenantId());
      normalizedLead.ownerId = owner?.id ?? null;
      normalizedLead.ownerTeamId = owner?.teamId ?? null;
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }

    const fingerprintKey = this.tenantQuery.scopedKey(normalizedLead.sourceFingerprint, normalizedLead.tenantId);
    const existingLead = this.leadsByFingerprint.get(fingerprintKey);
    if (existingLead) {
      const withinDedupWindow =
        normalizedLead.createdAt.getTime() - existingLead.createdAt.getTime() <= DEDUP_WINDOW_MS;

      if (withinDedupWindow) {
        const dispatchResult = this.leadIntakeWorkflow.dispatchLeadCaptured(existingLead);
        return attachAuditMetadata(
          {
            duplicate: true,
            lead: existingLead,
            intakeEvent: dispatchResult.intakeEvent,
            asyncEnrichmentQueued: dispatchResult.asyncEnrichmentQueued
          },
          {
            resourceId: existingLead.id,
            before: null,
            after: existingLead
          }
        );
      }
    }

    if (this.isPersistenceEnabled()) {
      await this.prisma.lead.create({
        data: {
          id: normalizedLead.id,
          tenantId: normalizedLead.tenantId,
        ownerId: normalizedLead.ownerId,
        ownerTeamId: normalizedLead.ownerTeamId,
        accountId: normalizedLead.accountId,
          contactId: normalizedLead.contactId,
          firstName: normalizedLead.firstName,
          lastName: normalizedLead.lastName,
          fullName: normalizedLead.fullName,
          email: normalizedLead.email,
          phone: normalizedLead.phone,
          emailDomain: normalizedLead.emailDomain,
          companyName: normalizedLead.companyName,
          companyNormalizedName: normalizedLead.companyNormalizedName,
          companyNameHash: normalizedLead.companyNameHash,
          sourceFingerprint: normalizedLead.sourceFingerprint,
          jobTitle: normalizedLead.jobTitle,
          sourceChannel: normalizedLead.sourceChannel,
          sourceCampaign: normalizedLead.sourceCampaign,
          leadScore: normalizedLead.leadScore,
          icpFit: normalizedLead.icpFit as PrismaIcpFit | null | undefined,
          leadStatus: normalizedLead.leadStatus as PrismaLeadStatus,
          sourceSystem: normalizedLead.sourceSystem,
          sourceRecordId: normalizedLead.sourceRecordId,
          createdAt: normalizedLead.createdAt,
          updatedAt: normalizedLead.updatedAt,
          deletedAt: normalizedLead.deletedAt
        }
      });
    }

    this.cacheLead(normalizedLead);
    const dispatchResult = this.leadIntakeWorkflow.dispatchLeadCaptured(normalizedLead);

    return attachAuditMetadata(
      {
        duplicate: false,
        lead: normalizedLead,
        intakeEvent: dispatchResult.intakeEvent,
        asyncEnrichmentQueued: dispatchResult.asyncEnrichmentQueued
      },
      {
        resourceId: normalizedLead.id,
        before: null,
        after: normalizedLead
      }
    );
  }

  findById(id: string) {
    return this.tenantQuery.findByIdOrThrow(this.leadsById, id, "Lead");
  }

  getAccessContext(id: string) {
    const lead = this.findById(id);
    return {
      resourceType: "lead" as const,
      resourceId: lead.id,
      ownerId: lead.ownerId ?? null,
      teamId: lead.ownerTeamId ?? null
    };
  }

  listByCompanyName(companyName: string) {
    const normalizedTarget = companyName.trim().toLowerCase();
    return this.tenantQuery.filter(this.leadsById.values()).filter(
      (lead) => lead.companyName.trim().toLowerCase() === normalizedTarget
    );
  }

  markOutreachSignal(leadId: string, signal: "sent" | "opened" | "replied" | "booked") {
    const lead = this.findById(leadId);

    if (signal === "replied" || signal === "booked") {
      lead.leadStatus = "ROUTED";
    }

    lead.updatedAt = new Date();
    void this.persistLeadUpdate(lead);
    return lead;
  }

  applyWorkflowMatch(leadId: string, input: { accountId?: string | null; updatedAt: string }) {
    const lead = this.findById(leadId);
    lead.accountId = input.accountId ?? lead.accountId ?? null;
    lead.leadStatus = "VALIDATED";
    lead.updatedAt = new Date(input.updatedAt);
    void this.persistLeadUpdate(lead);
    return lead;
  }

  applyWorkflowScore(leadId: string, input: { leadScore: number; updatedAt: string }) {
    const lead = this.findById(leadId);
    lead.leadScore = input.leadScore;
    lead.icpFit = this.toIcpFit(input.leadScore);
    lead.leadStatus = input.leadScore >= LEAD_SCORE_THRESHOLD_MQL ? "MQL" : "VALIDATED";
    lead.updatedAt = new Date(input.updatedAt);
    void this.persistLeadUpdate(lead);
    return lead;
  }

  applyRoutingDecision(leadId: string, input: { ownerId?: string | null; updatedAt: string }) {
    const lead = this.findById(leadId);
    lead.ownerId = input.ownerId ?? lead.ownerId ?? null;
    lead.leadStatus = "ROUTED";
    lead.updatedAt = new Date(input.updatedAt);
    void this.persistLeadUpdate(lead);
    return lead;
  }

  private cacheLead(lead: LeadEntity) {
    this.leadsById.set(lead.id, lead);
    this.leadsByFingerprint.set(this.tenantQuery.scopedKey(lead.sourceFingerprint, lead.tenantId), lead);
  }

  private isPersistenceEnabled() {
    return process.env.NODE_ENV !== "test" || process.env.CRM_ENABLE_LEAD_DB_PERSISTENCE === "true";
  }

  private toLeadEntity(lead: PrismaLeadModel): LeadEntity {
    return {
      id: lead.id,
      tenantId: lead.tenantId,
      ownerId: lead.ownerId,
      ownerTeamId: lead.ownerTeamId,
      accountId: lead.accountId,
      contactId: lead.contactId,
      firstName: lead.firstName,
      lastName: lead.lastName,
      fullName: lead.fullName,
      email: lead.email,
      phone: lead.phone,
      emailDomain: lead.emailDomain,
      companyName: lead.companyName,
      companyNormalizedName: lead.companyNormalizedName,
      companyNameHash: lead.companyNameHash,
      sourceFingerprint: lead.sourceFingerprint,
      jobTitle: lead.jobTitle,
      sourceChannel: lead.sourceChannel,
      sourceCampaign: lead.sourceCampaign,
      leadScore: lead.leadScore,
      icpFit: lead.icpFit,
      leadStatus: lead.leadStatus,
      sourceSystem: lead.sourceSystem,
      sourceRecordId: lead.sourceRecordId,
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt,
      deletedAt: lead.deletedAt
    };
  }

  private async persistLeadUpdate(lead: LeadEntity) {
    if (!this.isPersistenceEnabled()) {
      return;
    }

    await this.prisma.lead.update({
      where: {
        id: lead.id
      },
      data: {
        ownerId: lead.ownerId,
        ownerTeamId: lead.ownerTeamId,
        accountId: lead.accountId,
        contactId: lead.contactId,
        leadScore: lead.leadScore,
        icpFit: lead.icpFit as PrismaIcpFit | null | undefined,
        leadStatus: lead.leadStatus as PrismaLeadStatus,
        updatedAt: lead.updatedAt
      }
    });
  }

  private toIcpFit(score: number): IcpFit {
    if (score >= 85) {
      return "A";
    }

    if (score >= 70) {
      return "B";
    }

    if (score >= 50) {
      return "C";
    }

    return "D";
  }
}
