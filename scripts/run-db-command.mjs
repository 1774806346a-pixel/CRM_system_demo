import { copyFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

function findRepoRoot(startDir = process.cwd()) {
  let currentDir = resolve(startDir);

  while (currentDir !== dirname(currentDir)) {
    if (existsSync(resolve(currentDir, "pnpm-workspace.yaml"))) {
      return currentDir;
    }

    currentDir = dirname(currentDir);
  }

  throw new Error("Unable to find repository root containing pnpm-workspace.yaml.");
}

function executablePath(repoRoot, binaryName) {
  const extension = process.platform === "win32" ? ".CMD" : "";
  return resolve(repoRoot, "apps/api/node_modules/.bin", `${binaryName}${extension}`);
}

export function listMigrationFiles(repoRoot = findRepoRoot()) {
  const migrationsDir = resolve(repoRoot, "apps/api/prisma/migrations");

  return readdirSync(migrationsDir)
    .filter((fileName) => /^\d{4}_.+\.sql$/.test(fileName))
    .sort((left, right) => left.localeCompare(right));
}

function readEnvFile(filePath) {
  const values = {};

  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    values[line.slice(0, separatorIndex)] = line.slice(separatorIndex + 1);
  }

  return values;
}

function run(command, args, cwd, options = {}) {
  const env = {
    ...process.env,
    ...options.env
  };

  const result =
    process.platform === "win32"
      ? spawnSync(
          "powershell",
          [
            "-NoProfile",
            "-Command",
            `& '${command.replace(/'/g, "''")}' ${args.map((arg) => `'${arg.replace(/'/g, "''")}'`).join(" ")}`
          ],
          {
            cwd,
            env,
            stdio: "inherit"
          }
        )
      : spawnSync(command, args, {
          cwd,
          env,
          stdio: "inherit"
        });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

export function runDbCommand(mode, startDir = process.cwd()) {
  const repoRoot = findRepoRoot(startDir);
  const rootEnvFile = resolve(repoRoot, ".env");
  const apiEnvFile = resolve(repoRoot, "apps/api/.env");
  const prismaSchema = resolve(repoRoot, "apps/api/prisma/schema.prisma");
  const prismaBin = executablePath(repoRoot, "prisma");
  const tsxBin = executablePath(repoRoot, "tsx");
  const vitestBin = executablePath(repoRoot, "vitest");
  const apiCwd = resolve(repoRoot, "apps/api");

  if (mode === "plan:migrate") {
    console.log(listMigrationFiles(repoRoot).join("\n"));
    return;
  }

  if (!existsSync(rootEnvFile)) {
    console.error("Missing root .env file. Copy .env.example to .env before running database commands.");
    process.exit(1);
  }

  copyFileSync(rootEnvFile, apiEnvFile);
  const rootEnv = readEnvFile(rootEnvFile);

  switch (mode) {
    case "migrate":
      for (const migrationFile of listMigrationFiles(repoRoot)) {
        run(
          prismaBin,
          ["db", "execute", "--schema", prismaSchema, "--file", resolve(apiCwd, "prisma/migrations", migrationFile)],
          apiCwd
        );
      }
      run(prismaBin, ["generate", "--schema", prismaSchema], apiCwd);
      break;
    case "seed":
      run(tsxBin, ["prisma/seed.ts"], apiCwd);
      break;
    case "validate":
      run(prismaBin, ["validate", "--schema", prismaSchema], apiCwd);
      break;
    case "generate":
      run(prismaBin, ["generate", "--schema", prismaSchema], apiCwd);
      break;
    case "smoke":
      run(vitestBin, ["run", "./test/db-smoke.int.spec.ts"], apiCwd, {
        env: {
          DATABASE_URL: rootEnv.DATABASE_URL,
          REDIS_URL: rootEnv.REDIS_URL
        }
      });
      break;
    default:
      console.error("Unknown db command. Use one of: migrate, plan:migrate, seed, validate, generate, smoke.");
      process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runDbCommand(process.argv[2]);
}
