import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const repoRoot = join(process.cwd(), "../..");
const migrationsDir = join(process.cwd(), "prisma", "migrations");

function migrationFiles() {
  return readdirSync(migrationsDir)
    .filter((fileName) => /^\d{4}_.+\.sql$/.test(fileName))
    .sort((left, right) => left.localeCompare(right));
}

describe("migration runner coverage", () => {
  it("plans every SQL migration in sorted order without requiring a live database", () => {
    const result = spawnSync(
      process.execPath,
      ["scripts/run-db-command.mjs", "plan:migrate"],
      {
        cwd: repoRoot,
        encoding: "utf8"
      }
    );

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.trim().split(/\r?\n/)).toEqual(migrationFiles());
  });

  it("keeps the API db:migrate script on the shared dynamic runner", () => {
    const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
    const migrateScript = packageJson.scripts["db:migrate"];

    expect(migrateScript).toContain("../../scripts/run-db-command.mjs migrate");
    expect(migrateScript).not.toMatch(/000\d_.+\.sql/);
  });
});
