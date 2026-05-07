import test from "node:test";
import assert from "node:assert/strict";
import { createStartupPlan } from "./dev-all-plan.mjs";

test("skips database setup when local dependencies are unavailable", () => {
  const plan = createStartupPlan({
    hasApi: true,
    hasWeb: true,
    hasPrismaSchema: true,
    dependenciesReady: false
  });

  assert.equal(plan.shouldRunDatabaseSetup, false);
  assert.match(plan.dependencyWarning ?? "", /PostgreSQL and Redis/i);
});

test("runs database setup when prisma exists and dependencies are ready", () => {
  const plan = createStartupPlan({
    hasApi: true,
    hasWeb: true,
    hasPrismaSchema: true,
    dependenciesReady: true
  });

  assert.equal(plan.shouldRunDatabaseSetup, true);
  assert.equal(plan.dependencyWarning, null);
});
