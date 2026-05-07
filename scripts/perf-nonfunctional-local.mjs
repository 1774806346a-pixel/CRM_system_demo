import { spawnSync } from "node:child_process";

const specs = [
  "./test/nonfunc/lead-pipeline.sla.spec.ts",
  "./test/nonfunc/sql-review.sla.spec.ts",
  "./test/nonfunc/batch-ops.capacity.spec.ts",
  "./test/nonfunc/audit-traceability.spec.ts"
];

const result = spawnSync(
  "corepack",
  ["pnpm", "--filter", "@crm/api", "exec", "vitest", "run", ...specs],
  {
    stdio: "inherit",
    shell: process.platform === "win32"
  }
);

process.exit(result.status ?? 1);
