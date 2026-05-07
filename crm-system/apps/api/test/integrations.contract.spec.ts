import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("Integrations connector contract", () => {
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

  it("lists stable connector definitions and auth metadata", async () => {
    const response = await request(app.getHttpServer()).get("/integrations/connectors").expect(200);

    expect(response.body).toEqual({
      connectors: [
        {
          connectorType: "hubspot",
          displayName: "HubSpot",
          capabilities: {
            inboundLeadWebhook: true,
            outboundSqlStatusSync: true
          },
          auth: {
            scheme: "bearer+signature",
            tokenEnvVar: "HUBSPOT_ACCESS_TOKEN",
            secretEnvVar: "HUBSPOT_WEBHOOK_SECRET",
            headerName: "x-hubspot-signature-v3"
          }
        },
        {
          connectorType: "salesforce",
          displayName: "Salesforce",
          capabilities: {
            inboundLeadWebhook: true,
            outboundSqlStatusSync: true
          },
          auth: {
            scheme: "oauth2-bearer",
            tokenEnvVar: "SALESFORCE_ACCESS_TOKEN",
            secretEnvVar: "SALESFORCE_INSTANCE_URL",
            headerName: "authorization"
          }
        },
        {
          connectorType: "email",
          displayName: "Email",
          capabilities: {
            inboundLeadWebhook: false,
            outboundSqlStatusSync: true
          },
          auth: {
            scheme: "api-key",
            tokenEnvVar: "EMAIL_API_KEY",
            secretEnvVar: "EMAIL_FROM_ADDRESS",
            headerName: "x-email-api-key"
          }
        },
        {
          connectorType: "webhook",
          displayName: "Webhook",
          capabilities: {
            inboundLeadWebhook: true,
            outboundSqlStatusSync: true
          },
          auth: {
            scheme: "shared-secret",
            tokenEnvVar: "WEBHOOK_SHARED_SECRET",
            secretEnvVar: "WEBHOOK_TARGET_URL",
            headerName: "x-webhook-secret"
          }
        }
      ]
    });
  });

  it("maps HubSpot webhook leads into the normalized lead intake contract", async () => {
    const response = await request(app.getHttpServer())
      .post("/integrations/webhooks/hubspot/leads")
      .set("x-hubspot-signature-v3", "dev-signature")
      .send({
        objectId: "hs-contact-201",
        properties: {
          email: "  JANE.DOE@EXAMPLE.COM ",
          firstname: " Jane ",
          lastname: " Doe ",
          company: " Example Corp ",
          phone: " +1 (415) 555-0100 ",
          jobtitle: " VP RevOps ",
          hs_analytics_source: "PAID_SEARCH",
          utm_campaign: "Pipeline Push"
        }
      })
      .expect(201);

    expect(response.body.connectorType).toBe("hubspot");
    expect(response.body.direction).toBe("inbound");
    expect(response.body.objectType).toBe("lead");
    expect(response.body.externalRecordId).toBe("hs-contact-201");
    expect(response.body.mappedLead).toEqual({
      firstName: "Jane",
      lastName: "Doe",
      email: "jane.doe@example.com",
      phone: "14155550100",
      companyName: "Example Corp",
      jobTitle: "VP RevOps",
      sourceChannel: "paid_search",
      sourceCampaign: "pipeline push",
      sourceFingerprint: "hubspot:hs-contact-201"
    });
    expect(response.body.leadResult.duplicate).toBe(false);
    expect(response.body.leadResult.lead.companyName).toBe("Example Corp");
    expect(response.body.leadResult.lead.email).toBe("jane.doe@example.com");
  });

  it("maps Salesforce webhook leads into the normalized lead intake contract", async () => {
    const response = await request(app.getHttpServer())
      .post("/integrations/webhooks/salesforce/leads")
      .set("authorization", "Bearer dev-salesforce-token")
      .send({
        Id: "sf-lead-001",
        FirstName: " Mei ",
        LastName: " Lin ",
        Email: " MEI.LIN@ACME.EXAMPLE ",
        Phone: "138-1234-5678",
        Company: " Acme Greater China ",
        Title: " Director of IT ",
        LeadSource: "Partner Webinar",
        CampaignName: "FY26 Expansion"
      })
      .expect(201);

    expect(response.body.connectorType).toBe("salesforce");
    expect(response.body.mappedLead).toEqual({
      firstName: "Mei",
      lastName: "Lin",
      email: "mei.lin@acme.example",
      phone: "13812345678",
      companyName: "Acme Greater China",
      jobTitle: "Director of IT",
      sourceChannel: "partner webinar",
      sourceCampaign: "fy26 expansion",
      sourceFingerprint: "salesforce:sf-lead-001"
    });
    expect(response.body.leadResult.lead.fullName).toBe("Mei Lin");
  });

  it("syncs SQL review status through all outbound connectors with a stable result contract", async () => {
    const submitted = await request(app.getHttpServer())
      .post("/sqls")
      .send({
        needScenario: "客户计划推进数据治理项目",
        keyRoles: "IT Director",
        timeWindow: "2026-Q3",
        constraints: "预算审批中",
        latestInteractionSummary: "已完成首次需求确认"
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/sqls/${submitted.body.id}/review`)
      .send({
        status: "APPROVED",
        reviewerId: "manager_001",
        reviewerRole: "SalesManager"
      })
      .expect(201);

    const hubspot = await request(app.getHttpServer())
      .post(`/integrations/sync/hubspot/sqls/${submitted.body.id}/status`)
      .send({
        externalRecordId: "hubspot-contact-001"
      })
      .expect(201);

    const salesforce = await request(app.getHttpServer())
      .post(`/integrations/sync/salesforce/sqls/${submitted.body.id}/status`)
      .send({
        externalRecordId: "00QSF0000001"
      })
      .expect(201);

    const email = await request(app.getHttpServer())
      .post(`/integrations/sync/email/sqls/${submitted.body.id}/status`)
      .send({
        externalRecordId: "ops@example.com"
      })
      .expect(201);

    const webhook = await request(app.getHttpServer())
      .post(`/integrations/sync/webhook/sqls/${submitted.body.id}/status`)
      .send({
        externalRecordId: "crm-status-hook"
      })
      .expect(201);

    for (const response of [hubspot, salesforce, email, webhook]) {
      expect(response.body.direction).toBe("outbound");
      expect(response.body.objectType).toBe("sql-status");
      expect(response.body.status).toBe("accepted");
      expect(response.body.sqlId).toBe(submitted.body.id);
      expect(response.body.normalizedStatus).toEqual({
        sqlReviewStatus: "APPROVED",
        opportunityCreationAllowed: true,
        reason: "SQL_APPROVED"
      });
    }

    expect(hubspot.body.payload).toEqual({
      objectType: "contact",
      objectId: "hubspot-contact-001",
      properties: {
        hs_lead_status: "APPROVED",
        crm_sql_allowed: true,
        crm_sql_reason: "SQL_APPROVED"
      }
    });

    expect(salesforce.body.payload).toEqual({
      objectType: "Lead",
      objectId: "00QSF0000001",
      fields: {
        Status: "APPROVED",
        SQL_Eligible__c: true,
        SQL_Eligibility_Reason__c: "SQL_APPROVED"
      }
    });

    expect(email.body.payload).toEqual({
      template: "sql-status-update",
      to: "ops@example.com",
      subject: "SQL status updated: APPROVED",
      variables: {
        sqlId: submitted.body.id,
        sqlReviewStatus: "APPROVED",
        opportunityCreationAllowed: true,
        reason: "SQL_APPROVED"
      }
    });

    expect(webhook.body.payload).toEqual({
      eventType: "sql.status.updated",
      target: "crm-status-hook",
      body: {
        sqlId: submitted.body.id,
        sqlReviewStatus: "APPROVED",
        opportunityCreationAllowed: true,
        reason: "SQL_APPROVED"
      }
    });
  });
});
