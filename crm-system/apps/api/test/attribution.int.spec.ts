import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("Attribution and Funnel Insights API", () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true
      })
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it("calculates first-touch attribution with windowing, priority, and dedupe rules", async () => {
    const response = await request(app.getHttpServer())
      .get("/attribution/first-touch/lead_dev_002")
      .query({ tenantId: "tenant-dev" })
      .expect(200);

    expect(response.body.model).toBe("FIRST_TOUCH");
    expect(response.body.attributionWindowDays).toBe(90);
    expect(response.body.dedupWindowHours).toBe(24);
    expect(response.body.touch.id).toBe("touch_dev_002_form_fill");
    expect(response.body.touch.touchType).toBe("form_fill");
    expect(response.body.touch.sourceChannel).toBe("content");
    expect(response.body.touch.sourceCampaign).toBe("webinar-q2");
    expect(response.body.highestAchievedStage).toBe("WIN");
    expect(response.body.journey.winAt).toBe("2026-05-06T18:00:00.000Z");
    expect(response.body.consideredTouchIds).not.toContain("touch_dev_002_social_old");
    expect(response.body.consideredTouchIds).not.toContain("touch_dev_002_page_view_duplicate");
  });

  it("exposes attribution config with first-touch default and linear multi-touch extension", async () => {
    const response = await request(app.getHttpServer()).get("/attribution/models").expect(200);

    expect(response.body.defaultModel).toBe("FIRST_TOUCH");
    expect(response.body.supportedModels).toEqual(["FIRST_TOUCH", "LINEAR_MULTI_TOUCH"]);
    expect(response.body.config).toMatchObject({
      attributionWindowDays: 90,
      dedupWindowHours: 24,
      touchPriority: [
        "form_fill",
        "demo_request",
        "webinar_attendance",
        "content_download",
        "ad_click",
        "page_view"
      ],
      dedupeDimensions: ["leadId", "touchType", "sourceChannel", "sourceCampaign", "contentAsset"]
    });
  });

  it("calculates linear multi-touch attribution using the configured window and dedupe rules", async () => {
    const response = await request(app.getHttpServer())
      .get("/attribution/multi-touch/lead_dev_002")
      .query({ tenantId: "tenant-dev" })
      .expect(200);

    expect(response.body.model).toBe("LINEAR_MULTI_TOUCH");
    expect(response.body.attributionWindowDays).toBe(90);
    expect(response.body.dedupWindowHours).toBe(24);
    expect(response.body.highestAchievedStage).toBe("WIN");
    expect(response.body.consideredTouchIds).toEqual(["touch_dev_002_form_fill", "touch_dev_002_page_view"]);
    expect(response.body.consideredTouchIds).not.toContain("touch_dev_002_social_old");
    expect(response.body.consideredTouchIds).not.toContain("touch_dev_002_page_view_duplicate");
    expect(response.body.touches).toEqual([
      expect.objectContaining({
        id: "touch_dev_002_form_fill",
        attributionCredit: 0.5
      }),
      expect.objectContaining({
        id: "touch_dev_002_page_view",
        attributionCredit: 0.5
      })
    ]);
    expect(response.body.totalAttributionCredit).toBe(1);
  });

  it("generates a funnel snapshot grouped by first-touch source channel", async () => {
    const response = await request(app.getHttpServer())
      .get("/insights/funnel-snapshots")
      .query({
        tenantId: "tenant-dev",
        snapshotDate: "2026-05-06"
      })
      .expect(200);

    expect(response.body.tenantId).toBe("tenant-dev");
    expect(response.body.snapshotDate).toBe("2026-05-06");
    expect(response.body.attributionModel).toBe("FIRST_TOUCH");
    expect(response.body.generatedAt).toBe("2026-05-06T23:59:59.999Z");
    expect(response.body.schedule).toEqual({
      cadence: "daily",
      runAtUtc: "23:59",
      stagePath: ["LEAD", "MQL", "SQL", "OPPORTUNITY", "WIN"]
    });
    expect(response.body.totals).toEqual({
      validLeadCount: 3,
      mqlCount: 2,
      sqlCount: 2,
      opportunityCount: 2,
      winCount: 1
    });

    expect(response.body.rows).toEqual([
      {
        sourceChannel: "content",
        validLeadCount: 1,
        mqlCount: 1,
        sqlCount: 1,
        opportunityCount: 1,
        winCount: 1
      },
      {
        sourceChannel: "paid_search",
        validLeadCount: 1,
        mqlCount: 1,
        sqlCount: 1,
        opportunityCount: 1,
        winCount: 0
      },
      {
        sourceChannel: "partner",
        validLeadCount: 1,
        mqlCount: 0,
        sqlCount: 0,
        opportunityCount: 0,
        winCount: 0
      }
    ]);
  });
});
