# Observability Runbook

This baseline is local-first and uses the API process plus the local queue runtime page. It does not require Docker, docker-compose, Grafana containers, or external monitoring services.

## Local Endpoints

| Purpose | URL | Notes |
|---|---|---|
| Health check | `http://localhost:3000/health` | Basic API availability. |
| Prometheus-style metrics | `http://localhost:3000/observability/metrics` | Text format for local scraping or copy/paste inspection. |
| Dashboard summary | `http://localhost:3000/observability/dashboard` | JSON baseline for error rate, latency, and queue backlog. |
| Queue runtime JSON | `http://localhost:3000/observability/queues` | API-side queue snapshot and dead letters. |
| Queue runtime page | `http://localhost:3010/` | Local-only HTML page bound to `127.0.0.1`; equivalent runtime view while the repo uses the in-memory workflow queue. |

## Trace IDs And Logs

Every HTTP response includes `X-Request-Id` and `X-Trace-Id`. If the caller provides `x-request-id`, the API echoes it back; otherwise the API generates a UUID.

Request completion logs are structured JSON with:

- `timestamp`
- `level`
- `message`
- `requestId`
- `traceId`
- `method`
- `route`
- `statusCode`
- `latencyMs`

Use `requestId` when correlating HTTP logs with audit entries and incident notes.

## Key Metrics

| Metric | Meaning |
|---|---|
| `http_requests_total` | Request count by method, route, and status code. |
| `http_request_latency_ms_count/sum/p95` | Request latency baseline by method, route, and status code. |
| `ai_requests_total` | AI calls by provider, model version, and outcome. |
| `ai_latency_ms_count/sum/p95` | AI call latency. |
| `ai_fallbacks_total` | AI fallback count by provider and fallback reason. |
| `queue_jobs_enqueued_total` | Workflow jobs accepted into the local runtime. |
| `queue_jobs_completed_total` | Workflow jobs completed successfully. |
| `queue_jobs_failed_total` | Failed job attempts before retry/dead-letter handling. |
| `queue_dead_letters_total` | Jobs moved to dead letter after max attempts. |
| `queue_backlog` | Current queued job count. |
| `queue_inflight` | Current in-flight job count. |
| `queue_dead_letters` | Current dead-letter count. |
| `external_connector_requests_total` | Connector calls by connector, direction, object type, and outcome. |
| `external_connector_latency_ms_count/sum/p95` | Connector latency baseline. |

## Dashboard Baseline

The canonical lightweight dashboard is `GET /observability/dashboard`. Treat it as the local replacement for a containerized dashboard during Foundation development.

Healthy local baseline:

- `reliability.errorRate` is `0` during smoke tests.
- `latency.p95Ms` is stable for the same smoke path.
- `queue.backlog` returns to `0` after `WorkflowQueueService.awaitIdle()`.
- `queue.deadLetters` is `0` unless testing replay/dead-letter behavior.

Optional Grafana import JSON exists at `infra/grafana/dashboards/revenue-workflow.json`, but it is only a portable dashboard definition. Do not add containerized Grafana to this repo for local development.

## Alert Thresholds

Use these thresholds for staging/prod monitoring and manual local triage:

| Severity | Trigger | First action |
|---|---|---|
| P1 | `http_requests_total` 5xx error rate > 5% for 10 minutes | Stop rollout, assign on-call, check recent deploy and DB/Redis health. |
| P1 | `queue_backlog` grows for 15 minutes and `queue_jobs_completed_total` is flat | Pause producers if possible, inspect `http://localhost:3010/`, review dead letters. |
| P2 | `ai_fallbacks_total` increases above 10% of `ai_requests_total` for 30 minutes | Keep rules fallback enabled, check provider timeout/key/model settings. |
| P2 | Connector error outcome > 5% for one connector over 30 minutes | Disable that connector path or switch to manual import/export until auth/payload issue is fixed. |
| P2 | Request P95 latency doubles versus the previous local/staging baseline | Check route-level metrics and queue backlog before changing business logic. |

## On-Call Handling

1. Capture the incident start time, current release, and affected endpoint or workflow.
2. Open `GET /observability/dashboard` and record reliability, latency, and queue values.
3. Open `http://localhost:3010/` and record queued, in-flight, processed, and dead-letter counts.
4. Search structured logs by `requestId` or route.
5. If queue dead letters exist, inspect `GET /observability/queues` and replay only after the root cause is understood.
6. If AI failures are elevated, confirm `FEATURE_AI_SCORING` behavior and keep deterministic rule fallback active.
7. If connector failures are elevated, isolate by `connectorType`, validate headers/auth, then retry a single known-good payload.
8. For P1 incidents, pause rollout and follow `docs/rollback-playbook.md`.
9. After recovery, write a short note with cause, duration, user impact, metrics evidence, and prevention action.
