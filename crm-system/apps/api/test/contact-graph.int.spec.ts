import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { ContactGraphService } from "../src/modules/contact-graph/contact-graph.service.js";

describe("Contact Graph API", () => {
  let app: INestApplication;
  let contactGraphService: ContactGraphService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    contactGraphService = app.get(ContactGraphService);
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns contact graph nodes, missing roles, recommendations, and version", async () => {
    const response = await request(app.getHttpServer())
      .get("/contact-graph/acct_dev_001")
      .query({ stage: "QUALIFIED" })
      .expect(200);

    expect(response.body.nodes.length).toBeGreaterThan(0);
    expect(response.body.edges.length).toBeGreaterThan(0);
    expect(response.body.coverage).toContain("IT Director");
    expect(response.body.missingRoles).toContain("Procurement Manager");
    expect(response.body.recommendedContacts.length).toBeGreaterThan(0);
    expect(response.body.graphVersion).toBe("v1");
    expect(response.body.updatedAt).toBeTruthy();
  });

  it("recalculates graph after contact merge and role change", async () => {
    contactGraphService.mergeContacts("contact_dev_002", "contact_dev_001");
    contactGraphService.changeRole("contact_dev_001", "Procurement Manager");

    const response = await request(app.getHttpServer())
      .get("/contact-graph/acct_dev_001")
      .query({ stage: "QUALIFIED" })
      .expect(200);

    expect(response.body.nodes).toHaveLength(1);
    expect(response.body.nodes[0].roleLabel).toBe("Procurement Manager");
    expect(response.body.coverage).toContain("Procurement Manager");
    expect(response.body.graphVersion).toBe("v3");
  });
});
