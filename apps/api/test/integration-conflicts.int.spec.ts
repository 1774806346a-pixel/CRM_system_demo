import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { ConflictResolverService } from "../src/modules/integrations/conflicts/conflict-resolver.service.js";
import { FieldMappingService } from "../src/modules/integrations/field-mapping/field-mapping.service.js";

describe("Integration conflict governance", () => {
  let app: INestApplication;
  let fieldMappingService: FieldMappingService;
  let conflictResolverService: ConflictResolverService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    fieldMappingService = app.get(FieldMappingService);
    conflictResolverService = app.get(ConflictResolverService);
  });

  afterEach(async () => {
    await app.close();
  });

  it("exposes source-of-truth and field priority rules for all core objects", () => {
    expect(fieldMappingService.getSourceOfTruth("Lead").primarySourceSystem).toBe("internal");
    expect(fieldMappingService.getSourceOfTruth("Account").primarySourceSystem).toBe("salesforce");
    expect(fieldMappingService.getSourceOfTruth("Contact").primarySourceSystem).toBe("salesforce");
    expect(fieldMappingService.getSourceOfTruth("SQL").primarySourceSystem).toBe("internal");
    expect(fieldMappingService.getSourceOfTruth("Opportunity").primarySourceSystem).toBe("internal");

    const opportunityNameRule = fieldMappingService
      .getFieldMappings("Opportunity")
      .find((rule) => rule.internalField === "name");

    expect(opportunityNameRule?.externalField).toBe("opportunityName");
    expect(opportunityNameRule?.priorityOrder[0]).toBe("salesforce");
  });

  it("queues high-risk field changes and records arbitration on bidirectional sync", () => {
    fieldMappingService.registerRecord({
      objectType: "Opportunity",
      recordId: "opp_001",
      sourceSystem: "internal",
      values: {
        name: "Internal Deal",
        ownerId: "owner_internal",
        accountId: "acct_internal",
        opportunityStage: "DISCOVERY",
        expectedValue: 10000
      }
    });

    const inbound = fieldMappingService.syncRecord({
      objectType: "Opportunity",
      recordId: "opp_001",
      sourceSystem: "salesforce",
      direction: "INBOUND",
      changes: {
        opportunityName: "Salesforce Deal",
        owner: "owner_salesforce",
        accountId: "acct_salesforce",
        stage: "NEGOTIATION",
        expectedValue: 12000
      }
    });

    expect(inbound.appliedFields).toContain("name");
    expect(inbound.record.values.name).toBe("Salesforce Deal");
    expect(inbound.record.values.ownerId).toBe("owner_internal");
    expect(inbound.record.values.accountId).toBe("acct_internal");
    expect(inbound.record.values.opportunityStage).toBe("DISCOVERY");
    expect(conflictResolverService.listConflicts()).toHaveLength(3);

    const ownerConflict = conflictResolverService
      .listConflicts()
      .find((conflict) => conflict.fieldName === "ownerId");

    expect(ownerConflict?.reason).toContain("ownerId");

    const resolvedOwner = fieldMappingService.resolveConflict(ownerConflict!.id, {
      resolvedBy: "revops_admin",
      finalWriteValue: "owner_revops"
    });

    expect(resolvedOwner.record.values.ownerId).toBe("owner_revops");
    expect(resolvedOwner.conflict.status).toBe("RESOLVED");
    expect(resolvedOwner.conflict.arbiter).toBe("revops_admin");
    expect(resolvedOwner.conflict.arbiterAt).toBeDefined();
    expect(resolvedOwner.conflict.finalWriteValue).toBe("owner_revops");

    const outbound = fieldMappingService.syncRecord({
      objectType: "Opportunity",
      recordId: "opp_001",
      sourceSystem: "internal",
      direction: "OUTBOUND",
      changes: {
        opportunityName: "Internal Preferred Name",
        stage: "PROPOSAL"
      }
    });

    expect(outbound.record.values.name).toBe("Salesforce Deal");
    expect(outbound.record.values.opportunityStage).toBe("DISCOVERY");
    expect(outbound.conflictsQueued).toHaveLength(1);
    expect(outbound.conflictsQueued[0].fieldName).toBe("opportunityStage");
  });
});
