export function createStartupPlan({ hasApi, hasWeb, hasPrismaSchema, dependenciesReady }) {
  const shouldStartApps = hasApi && hasWeb;
  const shouldRunDatabaseSetup = shouldStartApps && hasPrismaSchema && dependenciesReady;
  const dependencyWarning =
    shouldStartApps && hasPrismaSchema && !dependenciesReady
      ? "PostgreSQL and Redis are not reachable yet. Cannot continue with app startup."
      : null;

  return {
    shouldStartApps,
    shouldRunDatabaseSetup,
    dependencyWarning
  };
}
