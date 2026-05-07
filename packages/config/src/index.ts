export type AiProvider = "openai" | "deepseek";
export type RuntimeEnvironment = "development" | "staging" | "production";
export type ReleaseFeature = "aiScoring" | "autoRouting" | "autoNurture";

export interface EnvironmentDefaults {
  nodeEnv: RuntimeEnvironment;
  appPort: number;
  webPort: number;
  bullBoardPort: number;
  databaseName: string;
  redisDb: number;
  databaseUrl: string;
  redisUrl: string;
  corsOrigin: string;
  viteApiBaseUrl: string;
  featureAiScoring: boolean;
  featureAutoRouting: boolean;
  featureAutoNurture: boolean;
}

export interface GrayReleaseScope {
  tenants: string[];
  teams: string[];
}

export interface FeatureScope {
  tenantId?: string;
  teamId?: string;
}

export interface AppConfig {
  nodeEnv: RuntimeEnvironment;
  dependencyMode: "local";
  appPort: number;
  webPort: number;
  bullBoardPort: number;
  databaseUrl: string;
  redisUrl: string;
  corsOrigin: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessTtl: string;
  jwtRefreshTtl: string;
  featureAiScoring: boolean;
  featureAutoRouting: boolean;
  featureAutoNurture: boolean;
  grayRelease: Record<ReleaseFeature, GrayReleaseScope>;
  ai: {
    provider: AiProvider;
    timeoutMs: number;
    maxRetries: number;
    openaiApiKey?: string;
    openaiModel?: string;
    deepseekApiKey?: string;
    deepseekBaseUrl?: string;
    deepseekModel?: string;
  };
}

const ENVIRONMENT_DEFAULTS: Record<RuntimeEnvironment, EnvironmentDefaults> = {
  development: {
    nodeEnv: "development",
    appPort: 3000,
    webPort: 5173,
    bullBoardPort: 3010,
    databaseName: "crm_dev",
    redisDb: 0,
    databaseUrl: "postgresql://crm:crm@localhost:5432/crm_dev?schema=public",
    redisUrl: "redis://localhost:6379/0",
    corsOrigin: "http://localhost:5173",
    viteApiBaseUrl: "http://localhost:3000",
    featureAiScoring: true,
    featureAutoRouting: true,
    featureAutoNurture: false
  },
  staging: {
    nodeEnv: "staging",
    appPort: 3100,
    webPort: 4173,
    bullBoardPort: 3110,
    databaseName: "crm_staging",
    redisDb: 1,
    databaseUrl: "postgresql://crm:crm@localhost:5432/crm_staging?schema=public",
    redisUrl: "redis://localhost:6379/1",
    corsOrigin: "http://localhost:4173",
    viteApiBaseUrl: "http://localhost:3100",
    featureAiScoring: true,
    featureAutoRouting: false,
    featureAutoNurture: false
  },
  production: {
    nodeEnv: "production",
    appPort: 3200,
    webPort: 4273,
    bullBoardPort: 3210,
    databaseName: "crm_prod",
    redisDb: 2,
    databaseUrl: "postgresql://crm:crm@localhost:5432/crm_prod?schema=public",
    redisUrl: "redis://localhost:6379/2",
    corsOrigin: "http://localhost:4273",
    viteApiBaseUrl: "http://localhost:3200",
    featureAiScoring: false,
    featureAutoRouting: false,
    featureAutoNurture: false
  }
};

function parseBoolean(value: string | undefined, fallback: boolean) {
  if (value == null) {
    return fallback;
  }

  return value.toLowerCase() === "true";
}

function parseNumber(value: string | undefined, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function normalizeRuntimeEnvironment(value: string | undefined): RuntimeEnvironment {
  if (value === "staging" || value === "production") {
    return value;
  }

  return "development";
}

function parseList(value: string | undefined): string[] {
  if (!value) {
    return [];
  }

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function scopeMatches(scope: GrayReleaseScope, requested: FeatureScope): boolean {
  const hasTenantScope = scope.tenants.length > 0;
  const hasTeamScope = scope.teams.length > 0;

  if (!hasTenantScope && !hasTeamScope) {
    return true;
  }

  return (
    (requested.tenantId != null && scope.tenants.includes(requested.tenantId)) ||
    (requested.teamId != null && scope.teams.includes(requested.teamId))
  );
}

export function getEnvironmentDefaults(environment: string | undefined): EnvironmentDefaults {
  return ENVIRONMENT_DEFAULTS[normalizeRuntimeEnvironment(environment)];
}

export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const environment = normalizeRuntimeEnvironment(env.NODE_ENV);
  const defaults = getEnvironmentDefaults(environment);
  const deepseekApiKey = env.DEEPSEEK_API_KEY?.trim();
  const openaiApiKey = env.OPENAI_API_KEY?.trim();
  const provider = (env.AI_PROVIDER?.trim() as AiProvider | undefined) ?? (deepseekApiKey ? "deepseek" : "openai");

  return {
    nodeEnv: defaults.nodeEnv,
    dependencyMode: "local",
    appPort: parseNumber(env.APP_PORT, defaults.appPort),
    webPort: parseNumber(env.WEB_PORT, defaults.webPort),
    bullBoardPort: parseNumber(env.BULL_BOARD_PORT, defaults.bullBoardPort),
    databaseUrl: env.DATABASE_URL ?? defaults.databaseUrl,
    redisUrl: env.REDIS_URL ?? defaults.redisUrl,
    corsOrigin: env.CORS_ORIGIN ?? defaults.corsOrigin,
    jwtAccessSecret: env.JWT_ACCESS_SECRET ?? "",
    jwtRefreshSecret: env.JWT_REFRESH_SECRET ?? "",
    jwtAccessTtl: env.JWT_ACCESS_TTL ?? "15m",
    jwtRefreshTtl: env.JWT_REFRESH_TTL ?? "7d",
    featureAiScoring: parseBoolean(env.FEATURE_AI_SCORING, defaults.featureAiScoring),
    featureAutoRouting: parseBoolean(env.FEATURE_AUTO_ROUTING, defaults.featureAutoRouting),
    featureAutoNurture: parseBoolean(env.FEATURE_AUTO_NURTURE, defaults.featureAutoNurture),
    grayRelease: {
      aiScoring: {
        tenants: parseList(env.GRAY_RELEASE_AI_SCORING_TENANTS),
        teams: parseList(env.GRAY_RELEASE_AI_SCORING_TEAMS)
      },
      autoRouting: {
        tenants: parseList(env.GRAY_RELEASE_AUTO_ROUTING_TENANTS),
        teams: parseList(env.GRAY_RELEASE_AUTO_ROUTING_TEAMS)
      },
      autoNurture: {
        tenants: parseList(env.GRAY_RELEASE_AUTO_NURTURE_TENANTS),
        teams: parseList(env.GRAY_RELEASE_AUTO_NURTURE_TEAMS)
      }
    },
    ai: {
      provider,
      timeoutMs: parseNumber(env.AI_TIMEOUT_MS, 15000),
      maxRetries: parseNumber(env.AI_MAX_RETRIES, 2),
      openaiApiKey,
      openaiModel: env.OPENAI_MODEL?.trim() || "gpt-5-mini",
      deepseekApiKey,
      deepseekBaseUrl: env.DEEPSEEK_BASE_URL?.trim() || "https://api.deepseek.com",
      deepseekModel: env.DEEPSEEK_MODEL?.trim() || "deepseek-chat"
    }
  };
}

export function isFeatureEnabledForScope(config: AppConfig, feature: ReleaseFeature, scope: FeatureScope): boolean {
  const enabledByFeature: Record<ReleaseFeature, boolean> = {
    aiScoring: config.featureAiScoring,
    autoRouting: config.featureAutoRouting,
    autoNurture: config.featureAutoNurture
  };

  return enabledByFeature[feature] && scopeMatches(config.grayRelease[feature], scope);
}
