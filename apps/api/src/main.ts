import "reflect-metadata";
import { loadAppConfig } from "@crm/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { WorkflowQueueService } from "./modules/queues/queue-runtime.service.js";
import { startLocalQueueDashboard } from "./modules/queues/queue-dashboard.js";

async function bootstrap() {
  const config = loadAppConfig();
  const app = await NestFactory.create(AppModule, { cors: true });

  app.enableCors({
    origin: config.corsOrigin
  });

  await app.listen(config.appPort, "0.0.0.0");
  const queueDashboard = await startLocalQueueDashboard({
    queueRuntime: app.get(WorkflowQueueService),
    port: config.bullBoardPort
  }).catch((error: unknown) => {
    console.warn(
      `Queue runtime dashboard skipped on localhost:${config.bullBoardPort}: ${
        error instanceof Error ? error.message : "unknown_error"
      }`
    );
    return null;
  });
  if (queueDashboard) {
    const closeQueueDashboard = () => {
      queueDashboard.close();
    };
    process.once("SIGINT", closeQueueDashboard);
    process.once("SIGTERM", closeQueueDashboard);
  }

  console.log(
    `API listening on http://localhost:${config.appPort} (ai=${config.ai.provider}, scoring=${config.featureAiScoring})`
  );
  if (queueDashboard) {
    console.log(`Queue runtime dashboard listening on http://localhost:${config.bullBoardPort}`);
  }
}

void bootstrap();
