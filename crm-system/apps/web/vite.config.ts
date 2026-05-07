import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { coverageConfigDefaults } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.WEB_PORT ?? 5173),
    host: "0.0.0.0"
  },
  test: {
    environment: "jsdom",
    setupFiles: "./tests/setup.ts",
    include: ["src/**/*.{test,spec}.{ts,tsx}", "tests/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      all: false,
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      reportsDirectory: "./coverage",
      include: ["src/App.tsx", "src/app/**/*.tsx", "src/features/auth/**/*.{ts,tsx}"],
      exclude: [...coverageConfigDefaults.exclude, "dist/**", "tests/**", "src/main.tsx"],
      thresholds: {
        lines: 65,
        functions: 65,
        statements: 65,
        branches: 60
      }
    }
  }
});
