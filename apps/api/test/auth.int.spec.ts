import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";

describe("Auth API", () => {
  let app: INestApplication;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(async () => {
    originalEnv = { ...process.env };
    process.env.NODE_ENV = "development";
    process.env.JWT_ACCESS_SECRET = "test-access-secret";
    process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
    process.env.JWT_ACCESS_TTL = "1s";
    process.env.JWT_REFRESH_TTL = "1h";

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    process.env = originalEnv;
  });

  it("logs in with the local dev account and returns the current user", async () => {
    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({
        email: "dev@crm.local",
        password: "devpass123"
      })
      .expect(201);

    expect(loginResponse.body.user.email).toBe("dev@crm.local");
    expect(loginResponse.body.accessToken).toEqual(expect.any(String));
    expect(loginResponse.body.refreshToken).toEqual(expect.any(String));

    const meResponse = await request(app.getHttpServer())
      .get("/auth/me")
      .set("Authorization", `Bearer ${loginResponse.body.accessToken}`)
      .expect(200);

    expect(meResponse.body.email).toBe("dev@crm.local");
    expect(meResponse.body.name).toBe("Local Developer");
  });

  it("refreshes the session after the access token expires", async () => {
    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({
        email: "dev@crm.local",
        password: "devpass123"
      })
      .expect(201);

    await new Promise((resolve) => setTimeout(resolve, 1100));

    await request(app.getHttpServer())
      .get("/auth/me")
      .set("Authorization", `Bearer ${loginResponse.body.accessToken}`)
      .expect(401);

    const refreshResponse = await request(app.getHttpServer())
      .post("/auth/refresh")
      .send({
        refreshToken: loginResponse.body.refreshToken
      })
      .expect(201);

    expect(refreshResponse.body.accessToken).toEqual(expect.any(String));
    expect(refreshResponse.body.refreshToken).toEqual(expect.any(String));
    expect(refreshResponse.body.refreshToken).not.toBe(loginResponse.body.refreshToken);

    await request(app.getHttpServer())
      .get("/auth/me")
      .set("Authorization", `Bearer ${refreshResponse.body.accessToken}`)
      .expect(200);
  });

  it("rejects invalid bearer and refresh tokens", async () => {
    await request(app.getHttpServer())
      .get("/auth/me")
      .set("Authorization", "Bearer invalid-token")
      .expect(401);

    await request(app.getHttpServer())
      .post("/auth/refresh")
      .send({
        refreshToken: "invalid-token"
      })
      .expect(401);
  });
});
