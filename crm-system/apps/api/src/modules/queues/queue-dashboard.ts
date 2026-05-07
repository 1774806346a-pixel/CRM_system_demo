import { createServer, type Server } from "node:http";
import type { WorkflowDeadLetterRecord, WorkflowQueueService } from "./queue-runtime.service.js";
import { defaultMetricsRegistry } from "../observability/metrics.js";

export interface QueueDashboardViewModel {
  generatedAt: string;
  snapshot: ReturnType<WorkflowQueueService["getSnapshot"]>;
  deadLetters: WorkflowDeadLetterRecord[];
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderQueueDashboardHtml(viewModel: QueueDashboardViewModel) {
  const processedKeys = viewModel.snapshot.processedKeys
    .slice(-20)
    .map((key) => `<li>${escapeHtml(key)}</li>`)
    .join("");
  const deadLetters = viewModel.deadLetters
    .map(
      (record) =>
        `<li><strong>${escapeHtml(record.jobName)}</strong> ${escapeHtml(record.deadLetterId)}: ${escapeHtml(record.errorMessage)}</li>`
    )
    .join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Workflow Queue Runtime</title>
    <style>
      :root {
        color-scheme: light;
        font-family: "Segoe UI", sans-serif;
        background: #f6f4ef;
        color: #232018;
      }
      body {
        margin: 0;
        padding: 32px;
      }
      main {
        max-width: 960px;
        margin: 0 auto;
      }
      h1 {
        margin: 0 0 8px;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 16px;
        margin: 24px 0;
      }
      .card {
        background: #fffaf0;
        border: 1px solid #ded4bf;
        border-radius: 16px;
        padding: 18px;
        box-shadow: 0 12px 28px rgba(58, 46, 27, 0.08);
      }
      .value {
        display: block;
        font-size: 36px;
        font-weight: 800;
        line-height: 1;
      }
      code {
        background: #ece2cf;
        border-radius: 8px;
        padding: 2px 6px;
      }
      li {
        margin: 8px 0;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>Workflow Queue Runtime</h1>
      <p>Local-only queue dashboard for the in-repo workflow runtime. Generated at <code>${escapeHtml(viewModel.generatedAt)}</code>.</p>
      <section class="grid" aria-label="Queue summary">
        <article class="card"><span class="value">${viewModel.snapshot.queuedCount}</span>Queued</article>
        <article class="card"><span class="value">${viewModel.snapshot.inflightCount}</span>In Flight</article>
        <article class="card"><span class="value">${viewModel.snapshot.processedKeys.length}</span>Processed</article>
        <article class="card"><span class="value">${viewModel.snapshot.deadLetterCount}</span>Dead Letters</article>
      </section>
      <section class="card">
        <h2>Recent Processed Keys</h2>
        <ul>${processedKeys || "<li>No processed jobs yet.</li>"}</ul>
      </section>
      <section class="card">
        <h2>Dead Letters</h2>
        <ul>${deadLetters || "<li>No dead letters.</li>"}</ul>
      </section>
      <p>JSON: <a href="/queues">/queues</a> · Metrics: <a href="/metrics">/metrics</a></p>
    </main>
  </body>
</html>`;
}

export function startLocalQueueDashboard(input: {
  queueRuntime: WorkflowQueueService;
  port: number;
  host?: string;
}): Promise<Server> {
  const host = input.host ?? "127.0.0.1";
  const server = createServer((request, response) => {
    const viewModel: QueueDashboardViewModel = {
      generatedAt: new Date().toISOString(),
      snapshot: input.queueRuntime.getSnapshot(),
      deadLetters: input.queueRuntime.listDeadLetters()
    };

    if (request.url?.startsWith("/queues")) {
      response.setHeader("Content-Type", "application/json; charset=utf-8");
      response.end(JSON.stringify(viewModel, null, 2));
      return;
    }

    if (request.url?.startsWith("/metrics")) {
      response.setHeader("Content-Type", "text/plain; version=0.0.4");
      response.end(defaultMetricsRegistry.renderPrometheus());
      return;
    }

    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end(renderQueueDashboardHtml(viewModel));
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(input.port, host, () => {
      server.off("error", reject);
      resolve(server);
    });
  });
}
