import { Injectable, NotFoundException } from "@nestjs/common";
import type { AttributionTouchEntity } from "./attribution-touch.entity.js";
import type { LeadJourneyRecord } from "./attribution.types.js";

@Injectable()
export class AttributionQuery {
  private readonly journeys: LeadJourneyRecord[] = [
    {
      leadId: "lead_dev_001",
      tenantId: "tenant-dev",
      accountId: "acct_dev_001",
      leadAt: new Date("2026-05-05T09:00:00.000Z"),
      mqlAt: new Date("2026-05-05T09:00:00.000Z"),
      sqlAt: new Date("2026-05-06T08:00:00.000Z"),
      opportunityAt: new Date("2026-05-06T12:00:00.000Z"),
      winAt: null
    },
    {
      leadId: "lead_dev_002",
      tenantId: "tenant-dev",
      accountId: "acct_dev_001",
      leadAt: new Date("2026-05-04T10:00:00.000Z"),
      mqlAt: new Date("2026-05-04T10:00:00.000Z"),
      sqlAt: new Date("2026-05-05T09:00:00.000Z"),
      opportunityAt: new Date("2026-05-05T17:00:00.000Z"),
      winAt: new Date("2026-05-06T18:00:00.000Z")
    },
    {
      leadId: "lead_dev_003",
      tenantId: "tenant-dev",
      accountId: "acct_dev_002",
      leadAt: new Date("2026-05-03T15:00:00.000Z"),
      mqlAt: null,
      sqlAt: null,
      opportunityAt: null,
      winAt: null
    }
  ];

  private readonly touches: AttributionTouchEntity[] = [
    {
      id: "touch_dev_001_ad",
      tenantId: "tenant-dev",
      leadId: "lead_dev_001",
      accountId: "acct_dev_001",
      sqlId: null,
      opportunityId: null,
      touchType: "ad_click",
      sourceChannel: "paid_search",
      sourceCampaign: "brand-q2",
      contentAsset: null,
      touchAt: new Date("2026-05-01T09:00:00.000Z"),
      weight: 1,
      sourceSystem: "seed",
      sourceRecordId: "touch_dev_001_ad",
      createdAt: new Date("2026-05-01T09:00:00.000Z"),
      updatedAt: new Date("2026-05-01T09:00:00.000Z"),
      deletedAt: null
    },
    {
      id: "touch_dev_001_content",
      tenantId: "tenant-dev",
      leadId: "lead_dev_001",
      accountId: "acct_dev_001",
      sqlId: null,
      opportunityId: null,
      touchType: "content_download",
      sourceChannel: "content",
      sourceCampaign: "whitepaper-q2",
      contentAsset: "ai-playbook",
      touchAt: new Date("2026-05-01T11:00:00.000Z"),
      weight: 1,
      sourceSystem: "seed",
      sourceRecordId: "touch_dev_001_content",
      createdAt: new Date("2026-05-01T11:00:00.000Z"),
      updatedAt: new Date("2026-05-01T11:00:00.000Z"),
      deletedAt: null
    },
    {
      id: "touch_dev_002_social_old",
      tenantId: "tenant-dev",
      leadId: "lead_dev_002",
      accountId: "acct_dev_001",
      sqlId: null,
      opportunityId: null,
      touchType: "page_view",
      sourceChannel: "social",
      sourceCampaign: "always-on",
      contentAsset: "landing-page",
      touchAt: new Date("2026-01-01T08:00:00.000Z"),
      weight: 1,
      sourceSystem: "seed",
      sourceRecordId: "touch_dev_002_social_old",
      createdAt: new Date("2026-01-01T08:00:00.000Z"),
      updatedAt: new Date("2026-01-01T08:00:00.000Z"),
      deletedAt: null
    },
    {
      id: "touch_dev_002_page_view",
      tenantId: "tenant-dev",
      leadId: "lead_dev_002",
      accountId: "acct_dev_001",
      sqlId: null,
      opportunityId: null,
      touchType: "page_view",
      sourceChannel: "content",
      sourceCampaign: "webinar-q2",
      contentAsset: "signup-page",
      touchAt: new Date("2026-04-25T09:00:00.000Z"),
      weight: 1,
      sourceSystem: "seed",
      sourceRecordId: "touch_dev_002_page_view",
      createdAt: new Date("2026-04-25T09:00:00.000Z"),
      updatedAt: new Date("2026-04-25T09:00:00.000Z"),
      deletedAt: null
    },
    {
      id: "touch_dev_002_page_view_duplicate",
      tenantId: "tenant-dev",
      leadId: "lead_dev_002",
      accountId: "acct_dev_001",
      sqlId: null,
      opportunityId: null,
      touchType: "page_view",
      sourceChannel: "content",
      sourceCampaign: "webinar-q2",
      contentAsset: "signup-page",
      touchAt: new Date("2026-04-25T17:00:00.000Z"),
      weight: 1,
      sourceSystem: "seed",
      sourceRecordId: "touch_dev_002_page_view_duplicate",
      createdAt: new Date("2026-04-25T17:00:00.000Z"),
      updatedAt: new Date("2026-04-25T17:00:00.000Z"),
      deletedAt: null
    },
    {
      id: "touch_dev_002_form_fill",
      tenantId: "tenant-dev",
      leadId: "lead_dev_002",
      accountId: "acct_dev_001",
      sqlId: null,
      opportunityId: null,
      touchType: "form_fill",
      sourceChannel: "content",
      sourceCampaign: "webinar-q2",
      contentAsset: "signup-page",
      touchAt: new Date("2026-04-25T09:00:00.000Z"),
      weight: 1,
      sourceSystem: "seed",
      sourceRecordId: "touch_dev_002_form_fill",
      createdAt: new Date("2026-04-25T09:00:00.000Z"),
      updatedAt: new Date("2026-04-25T09:00:00.000Z"),
      deletedAt: null
    },
    {
      id: "touch_dev_003_partner",
      tenantId: "tenant-dev",
      leadId: "lead_dev_003",
      accountId: "acct_dev_002",
      sqlId: null,
      opportunityId: null,
      touchType: "demo_request",
      sourceChannel: "partner",
      sourceCampaign: "solution-partner",
      contentAsset: null,
      touchAt: new Date("2026-05-02T08:00:00.000Z"),
      weight: 1,
      sourceSystem: "seed",
      sourceRecordId: "touch_dev_003_partner",
      createdAt: new Date("2026-05-02T08:00:00.000Z"),
      updatedAt: new Date("2026-05-02T08:00:00.000Z"),
      deletedAt: null
    }
  ];

  findJourney(tenantId: string, leadId: string) {
    const journey = this.journeys.find((record) => record.tenantId === tenantId && record.leadId === leadId);
    if (!journey) {
      throw new NotFoundException(`Lead journey ${leadId} not found`);
    }

    return journey;
  }

  listJourneys(tenantId: string) {
    return this.journeys.filter((record) => record.tenantId === tenantId);
  }

  listTouchesForLead(tenantId: string, leadId: string) {
    return this.touches.filter((touch) => touch.tenantId === tenantId && touch.leadId === leadId);
  }
}
