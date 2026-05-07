import { PrismaClient, IcpFit, LeadStatus, OpportunityStage, SqlReviewStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenantId = "tenant-dev";

  await prisma.tenant.upsert({
    where: { id: tenantId },
    update: {},
    create: {
      id: tenantId,
      name: "Local Development Tenant",
      phase: "foundation",
      isolationMode: "application-filter"
    }
  });

  const account = await prisma.account.upsert({
    where: {
      tenantId_normalizedNameHash: {
        tenantId,
        normalizedNameHash: "acme-consulting-hash"
      }
    },
    update: {},
    create: {
      id: "acct_dev_001",
      tenantId,
      name: "Acme Consulting",
      normalizedName: "acme consulting",
      normalizedNameHash: "acme-consulting-hash",
      website: "https://acme.example.com",
      domain: "acme.example.com",
      industry: "IT Services",
      region: "CN-East",
      accountTier: "A",
      sourceSystem: "seed",
      sourceRecordId: "acct_dev_001"
    }
  });

  const contact = await prisma.contact.upsert({
    where: { id: "contact_dev_001" },
    update: {},
    create: {
      id: "contact_dev_001",
      tenantId,
      accountId: account.id,
      firstName: "Li",
      lastName: "Wei",
      email: "li.wei@acme.example.com",
      phone: "13800000000",
      emailDomain: "acme.example.com",
      roleLabel: "IT Director",
      jobTitle: "IT Director",
      sourceSystem: "seed",
      sourceRecordId: "contact_dev_001"
    }
  });

  const leads = [
    {
      id: "lead_dev_001",
      fullName: "Li Wei",
      email: "li.wei@acme.example.com",
      phone: "13800000000",
      ownerId: "user_sdr_001",
      ownerTeamId: "team-revenue-alpha",
      sourceFingerprint: "lead-fingerprint-001",
      leadScore: 82,
      icpFit: IcpFit.A,
      leadStatus: LeadStatus.ROUTED
    },
    {
      id: "lead_dev_002",
      fullName: "Chen Yu",
      email: "chen.yu@acme.example.com",
      phone: "13900000000",
      ownerId: "user_ae_001",
      ownerTeamId: "team-revenue-alpha",
      sourceFingerprint: "lead-fingerprint-002",
      leadScore: 64,
      icpFit: IcpFit.B,
      leadStatus: LeadStatus.MQL
    },
    {
      id: "lead_dev_003",
      fullName: "Wang Hao",
      email: "wang.hao@acme.example.com",
      phone: "13700000000",
      ownerId: "user_sdr_001",
      ownerTeamId: "team-revenue-alpha",
      sourceFingerprint: "lead-fingerprint-003",
      leadScore: 40,
      icpFit: IcpFit.C,
      leadStatus: LeadStatus.VALIDATED
    }
  ];

  for (const lead of leads) {
    await prisma.lead.upsert({
      where: {
        tenantId_sourceFingerprint: {
          tenantId,
          sourceFingerprint: lead.sourceFingerprint
        }
      },
      update: {
        ownerId: lead.ownerId,
        ownerTeamId: lead.ownerTeamId
      },
      create: {
        id: lead.id,
        tenantId,
        ownerId: lead.ownerId,
        ownerTeamId: lead.ownerTeamId,
        accountId: account.id,
        contactId: contact.id,
        firstName: lead.fullName.split(" ")[0],
        lastName: lead.fullName.split(" ").slice(1).join(" "),
        fullName: lead.fullName,
        email: lead.email,
        phone: lead.phone,
        emailDomain: "acme.example.com",
        companyName: account.name,
        companyNormalizedName: account.normalizedName,
        companyNameHash: account.normalizedNameHash,
        sourceFingerprint: lead.sourceFingerprint,
        jobTitle: "Business Sponsor",
        sourceChannel: "content",
        sourceCampaign: "whitepaper-q2",
        leadScore: lead.leadScore,
        icpFit: lead.icpFit,
        leadStatus: lead.leadStatus,
        sourceSystem: "seed",
        sourceRecordId: lead.id
      }
    });
  }

  const sqlRecord = await prisma.sqlRecord.upsert({
    where: { id: "sql_dev_001" },
    update: {},
    create: {
      id: "sql_dev_001",
      tenantId,
      leadId: "lead_dev_001",
      accountId: account.id,
      primaryContactId: contact.id,
      sqlReviewStatus: SqlReviewStatus.APPROVED,
      needScenario: "客户计划推进数据治理与系统集成项目",
      keyRoles: "IT Director, Procurement Manager",
      timeWindow: "2026-Q3",
      constraints: "预算需审批，要求供应商有交付案例",
      latestInteractionSummary: "完成首次解决方案沟通并确认下一轮评估",
      submittedBy: "sdr_demo",
      reviewedBy: "manager_demo",
      reviewedAt: new Date(),
      sourceSystem: "seed",
      sourceRecordId: "sql_dev_001"
    }
  });

  await prisma.opportunity.upsert({
    where: { id: "opp_dev_001" },
    update: {},
    create: {
      id: "opp_dev_001",
      tenantId,
      accountId: account.id,
      sqlId: sqlRecord.id,
      name: "Acme Data Integration Program",
      ownerId: "ae_demo",
      expectedValue: 500000,
      expectedCloseDate: new Date("2026-09-30T00:00:00.000Z"),
      opportunityStage: OpportunityStage.QUALIFIED,
      probability: 35,
      sourceSystem: "seed",
      sourceRecordId: "opp_dev_001"
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
