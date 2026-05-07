import "reflect-metadata";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeAll, vi } from "vitest";

function loadLocalEnvDefaults() {
  const envPath = resolve(process.cwd(), ".env");

  if (!existsSync(envPath)) {
    return;
  }

  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex);

    process.env[key] ??= line.slice(separatorIndex + 1);
  }
}

loadLocalEnvDefaults();

process.env.NODE_ENV = "test";
process.env.TZ = "UTC";
process.env.DATABASE_URL ??= "postgresql://crm:crm@localhost:5432/crm_test?schema=public";
process.env.REDIS_URL ??= "redis://localhost:6379/1";
process.env.JWT_ACCESS_SECRET ??= "test-access-secret";
process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
process.env.JWT_ACCESS_TTL ??= "1s";
process.env.JWT_REFRESH_TTL ??= "1h";

beforeAll(() => {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  const redisUrl = process.env.REDIS_URL ?? "";
  const safeDatabaseHosts = ["localhost:5432", "127.0.0.1:5432"];
  const safeRedisHosts = ["localhost:6379", "127.0.0.1:6379"];

  if (!safeDatabaseHosts.some((host) => databaseUrl.includes(host))) {
    throw new Error(
      `Refusing to run API tests against a non-local database target: ${databaseUrl || "<empty DATABASE_URL>"}`
    );
  }

  if (!safeRedisHosts.some((host) => redisUrl.includes(host))) {
    throw new Error(`Refusing to run API tests against a non-local Redis target: ${redisUrl || "<empty REDIS_URL>"}`);
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
