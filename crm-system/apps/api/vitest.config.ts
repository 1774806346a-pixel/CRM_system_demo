import { coverageConfigDefaults, defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const currentDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@crm/config": resolve(currentDir, "../../packages/config/src/index.ts")
    }
  },
  test: {
    environment: "node",
    setupFiles: ["./test/setup.ts"],
    coverage: {
      all: false,
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      reportsDirectory: "./coverage",
      exclude: [
        ...coverageConfigDefaults.exclude,
        "dist/**",
        "prisma/**",
        "test/**"
      ],
      thresholds: {
        lines: 72,
        functions: 72,
        statements: 72,
        branches: 55
      }
    }
  }
});
