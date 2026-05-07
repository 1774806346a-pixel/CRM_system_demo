import { describe, expect, it } from "vitest";

import {
  getEnvironmentDefaults,
  isFeatureEnabledForScope,
  loadAppConfig,
  type ReleaseFeature
} from "../src/index";

describe("environment defaults", () => {
  it("isolates dev, staging, and prod runtime parameters", () => {
    expect(getEnvironmentDefaults("development")).toMatchObject({
      nodeEnv: "development",
      appPort: 3000,
      webPort: 5173,
      bullBoardPort: 3010,
      databaseName: "crm_dev",
      redisDb: 0
    });
    expect(getEnvironmentDefaults("staging")).toMatchObject({
      nodeEnv: "staging",
      appPort: 3100,
      webPort: 4173,
      bullBoardPort: 3110,
      databaseName: "crm_staging",
      redisDb: 1
    });
    expect(getEnvironmentDefaults("production")).toMatchObject({
      nodeEnv: "production",
      appPort: 3200,
      webPort: 4273,
      bullBoardPort: 3210,
      databaseName: "crm_prod",
      redisDb: 2
    });
  });

  it("keeps development dependencies on local PostgreSQL and local Redis", () => {
    const config = loadAppConfig({ NODE_ENV: "development" });

    expect(config.databaseUrl).toBe("postgresql://crm:crm@localhost:5432/crm_dev?schema=public");
    expect(config.redisUrl).toBe("redis://localhost:6379/0");
    expect(config.dependencyMode).toBe("local");
  });

  it("uses conservative production feature defaults", () => {
    const config = loadAppConfig({ NODE_ENV: "production" });

    expect(config.featureAiScoring).toBe(false);
    expect(config.featureAutoRouting).toBe(false);
    expect(config.featureAutoNurture).toBe(false);
  });
});

describe("gray release scoping", () => {
  it("enables features only for listed tenants or teams", () => {
    const config = loadAppConfig({
      NODE_ENV: "production",
      FEATURE_AI_SCORING: "true",
      FEATURE_AUTO_ROUTING: "true",
      FEATURE_AUTO_NURTURE: "false",
      GRAY_RELEASE_AI_SCORING_TENANTS: "tenant-alpha, tenant-beta",
      GRAY_RELEASE_AUTO_ROUTING_TEAMS: "team-sdr",
      GRAY_RELEASE_AUTO_NURTURE_TENANTS: "tenant-alpha"
    });

    expect(isFeatureEnabledForScope(config, "aiScoring", { tenantId: "tenant-alpha" })).toBe(true);
    expect(isFeatureEnabledForScope(config, "aiScoring", { tenantId: "tenant-gamma" })).toBe(false);
    expect(isFeatureEnabledForScope(config, "autoRouting", { teamId: "team-sdr" })).toBe(true);
    expect(isFeatureEnabledForScope(config, "autoRouting", { teamId: "team-ae" })).toBe(false);
    expect(isFeatureEnabledForScope(config, "autoNurture", { tenantId: "tenant-alpha" })).toBe(false);
  });

  it("treats an empty gray scope as all tenants and teams when the global flag is enabled", () => {
    const config = loadAppConfig({
      NODE_ENV: "staging",
      FEATURE_AUTO_ROUTING: "true"
    });

    expect(isFeatureEnabledForScope(config, "autoRouting", { tenantId: "tenant-any", teamId: "team-any" })).toBe(true);
  });

  it.each<ReleaseFeature>(["aiScoring", "autoRouting", "autoNurture"])(
    "returns false for %s when the global flag is disabled even if scope matches",
    (feature: ReleaseFeature) => {
      const config = loadAppConfig({
        NODE_ENV: "production",
        FEATURE_AI_SCORING: "false",
        FEATURE_AUTO_ROUTING: "false",
        FEATURE_AUTO_NURTURE: "false",
        GRAY_RELEASE_AI_SCORING_TENANTS: "tenant-alpha",
        GRAY_RELEASE_AUTO_ROUTING_TENANTS: "tenant-alpha",
        GRAY_RELEASE_AUTO_NURTURE_TENANTS: "tenant-alpha"
      });

      expect(isFeatureEnabledForScope(config, feature, { tenantId: "tenant-alpha" })).toBe(false);
    }
  );
});
