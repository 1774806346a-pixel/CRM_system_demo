import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { Socket } from "node:net";
import { resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { createStartupPlan } from "./dev-all-plan.mjs";

const repoRoot = resolve(process.cwd());
const envFile = resolve(repoRoot, ".env");
const apiPackage = resolve(repoRoot, "apps/api/package.json");
const webPackage = resolve(repoRoot, "apps/web/package.json");
const prismaSchema = resolve(repoRoot, "apps/api/prisma/schema.prisma");
const apiEnvFile = resolve(repoRoot, "apps/api/.env");
const webEnvFile = resolve(repoRoot, "apps/web/.env");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32"
  });

  if (result.error && options.allowFailure) {
    return false;
  }

  if (result.status !== 0) {
    if (options.allowFailure) {
      return false;
    }
    process.exit(result.status ?? 1);
  }

  return true;
}

function ensureEnv() {
  if (!existsSync(envFile)) {
    const exampleEnvFile = resolve(repoRoot, ".env.example");
    if (!existsSync(exampleEnvFile)) {
      console.error("Missing .env and .env.example. Cannot bootstrap local environment.");
      process.exit(1);
    }

    copyFileSync(exampleEnvFile, envFile);
    console.log("Created .env from .env.example.");
  }

  copyFileSync(envFile, apiEnvFile);
  copyFileSync(envFile, webEnvFile);
}

function readEnvValue(key) {
  const envContents = readFileSync(envFile, "utf8");

  for (const rawLine of envContents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    if (line.slice(0, separatorIndex) !== key) {
      continue;
    }

    return line.slice(separatorIndex + 1).trim();
  }

  return null;
}

function waitForTcpPort({ host, port, timeoutMs, intervalMs = 1000 }) {
  return new Promise((resolveReady) => {
    const deadline = Date.now() + timeoutMs;

    const attemptConnection = () => {
      const socket = new Socket();

      const finish = (ready) => {
        socket.removeAllListeners();
        socket.destroy();
        resolveReady(ready);
      };

      socket.setTimeout(Math.min(intervalMs, 1000));
      socket.once("connect", () => finish(true));
      socket.once("timeout", () => {
        if (Date.now() >= deadline) {
          finish(false);
          return;
        }

        setTimeout(attemptConnection, intervalMs);
      });
      socket.once("error", () => {
        if (Date.now() >= deadline) {
          finish(false);
          return;
        }

        setTimeout(attemptConnection, intervalMs);
      });

      socket.connect(port, host);
    };

    attemptConnection();
  });
}

function parseServiceEndpoint(key, fallbackPort) {
  const rawValue = readEnvValue(key);

  if (!rawValue) {
    return null;
  }

  try {
    const url = new URL(rawValue);
    return {
      key,
      value: rawValue,
      host: url.hostname,
      port: Number(url.port || fallbackPort)
    };
  } catch (error) {
    console.warn(`Unable to parse ${key} for readiness checks: ${error.message}`);
    return null;
  }
}

function getDependencyTargets() {
  return [
    {
      name: "PostgreSQL",
      endpoint: parseServiceEndpoint("DATABASE_URL", "5432")
    },
    {
      name: "Redis",
      endpoint: parseServiceEndpoint("REDIS_URL", "6379")
    }
  ];
}

function getRequestedDependencyMode(cliMode) {
  const envMode = process.env.DEV_DEPENDENCY_MODE ?? readEnvValue("DEV_DEPENDENCY_MODE");
  const requestedMode = cliMode ?? envMode ?? "local";

  if (requestedMode !== "local") {
    console.error(`Unsupported dependency mode: ${requestedMode}. Local PostgreSQL and Redis are required.`);
    process.exit(1);
  }

  return requestedMode;
}

async function checkDependencies({ waitForStartup }) {
  const targets = getDependencyTargets();
  const timeoutMs = waitForStartup ? 30000 : 1500;
  let allReady = true;

  for (const target of targets) {
    if (!target.endpoint) {
      console.warn(`Missing ${target.name} configuration in .env.`);
      allReady = false;
      continue;
    }

    console.log(
      `Checking ${target.name} at ${target.endpoint.host}:${target.endpoint.port} (${target.endpoint.key})...`
    );
    const ready = await waitForTcpPort({
      host: target.endpoint.host,
      port: target.endpoint.port,
      timeoutMs
    });

    if (!ready) {
      allReady = false;
      console.warn(`${target.name} is not reachable at ${target.endpoint.host}:${target.endpoint.port}.`);
    }
  }

  if (!allReady) {
    console.warn("");
    console.warn("Local PostgreSQL and Redis are required for development.");
    console.warn("Start both services on this machine, then rerun the command.");
    console.warn("");
  }

  return allReady;
}

async function prepareDependencies() {
  console.log("Using local dependency mode. Expecting PostgreSQL and Redis to already be running.");
  return checkDependencies({
    waitForStartup: false
  });
}

function stopDependencies() {
  console.log("Local PostgreSQL and Redis are managed outside this repo. Stop them with your local service manager if needed.");
}

function resetDependencies() {
  console.error("Automatic dependency reset is disabled. Reset the local PostgreSQL database with your local database tools.");
  process.exit(1);
}

async function startAppIfPresent(dependenciesReady) {
  const hasApi = existsSync(apiPackage);
  const hasWeb = existsSync(webPackage);

  if (!hasApi || !hasWeb) {
    console.log("");
    console.log("Root scaffold is ready, but application packages are not scaffolded yet.");
    console.log("Complete Task 2 (apps/api + apps/web) before using the full dev runtime.");
    console.log("");
    console.log("Expected local addresses after Task 2:");
    console.log("  API:  http://localhost:3000");
    console.log("  Web:  http://localhost:5173");
    console.log("  Docs: http://localhost:3000/docs");
    console.log("  Queue Dashboard: http://localhost:3010");
    return;
  }

  const hasPrismaSchema = existsSync(prismaSchema);
  const startupPlan = createStartupPlan({
    hasApi,
    hasWeb,
    hasPrismaSchema,
    dependenciesReady
  });

  if (startupPlan.dependencyWarning) {
    console.warn(startupPlan.dependencyWarning);
    process.exit(1);
  }

  if (startupPlan.shouldRunDatabaseSetup) {
    console.log("Prisma schema detected. Running database migrate + seed...");
    run("corepack", ["pnpm", "db:migrate"]);
    run("corepack", ["pnpm", "db:seed"]);
  } else {
    console.log("Skipping migrate + seed.");
  }

  console.log("Starting API and Web dev servers...");
  const apiProcess = spawn("corepack", ["pnpm", "dev:api"], {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  const webProcess = spawn("corepack", ["pnpm", "dev:web"], {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32"
  });

  const shutdown = () => {
    apiProcess.kill();
    webProcess.kill();
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  apiProcess.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`API process exited with code ${code}`);
      shutdown();
      process.exit(code);
    }
  });

  webProcess.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`Web process exited with code ${code}`);
      shutdown();
      process.exit(code);
    }
  });
}

function resolveCommand() {
  const action = process.argv[2] ?? "up";

  if (action === "local") {
    return {
      action: "up",
      dependencyMode: action
    };
  }

  if (action === "docker") {
    console.error("Docker mode is disabled. Use local PostgreSQL and Redis, then run: node scripts/dev-all.mjs");
    process.exit(1);
  }

  switch (action) {
    case "up":
      return {
        action,
        dependencyMode: process.argv[3] ?? null
      };
    case "down":
      return { action };
    case "reset":
      return { action };
    default:
      console.error(`Unknown mode: ${action}`);
      process.exit(1);
  }
}

const command = resolveCommand();

switch (command.action) {
  case "up":
    ensureEnv();
    await startAppIfPresent(
      await prepareDependencies(getRequestedDependencyMode(command.dependencyMode))
    );
    break;
  case "down":
    stopDependencies();
    break;
  case "reset":
    ensureEnv();
    resetDependencies();
    break;
}
