# Nonfunctional Acceptance: SLA, Capacity, and Audit

Task 21.5 validates the local acceptance baseline for the revenue workflow. The checks are intentionally local-service oriented: they run against the Nest test harness and do not assume Docker or containers. When a live PostgreSQL or Redis dependency is required for a future staging-grade run, start the local machine services first and keep `DATABASE_URL` / `REDIS_URL` pointed at `localhost`.

## Acceptance Gates

| Gate | Threshold | Local harness |
|---|---:|---|
| Lead core-link SLA | P95 <= 120s, P99 <= 300s | `apps/api/test/nonfunc/lead-pipeline.sla.spec.ts` posts sampled leads, waits for workflow idle, and computes percentiles from lead creation through routed completion. |
| Routing latency SLA | P95 <= 30s | `apps/api/test/nonfunc/lead-pipeline.sla.spec.ts` computes `Routed.occurredAt - LeadCaptured.occurredAt` for each sampled lead. |
| SQL review timeout | 24-hour timeout alert plus escalation path | `apps/api/test/nonfunc/sql-review.sla.spec.ts` forces an expired deadline and verifies a deterministic high-severity manager-on-call to RevOps escalation payload. |
| Batch capacity | Single batch >= 200 records | `apps/api/test/nonfunc/batch-ops.capacity.spec.ts` dry-runs 200 leads. Invalid owner rows are blocked before commit and routed to manual review as compensation. |
| Audit traceability | AI provenance and human draft diff are sample-traceable | `apps/api/test/nonfunc/audit-traceability.spec.ts` links the `LeadScored` AI event to an outreach revision with final human-edited content and reviewer metadata. |
| Failure reproduction | Commands and log locations documented | This file and `scripts/perf-nonfunctional-local.mjs` provide the one-command local repro path and log lookup notes. |

## Repro Commands

Run the deterministic Task 21.5 acceptance suite:

```powershell
node scripts/perf-nonfunctional-local.mjs
```

Equivalent direct command:

```powershell
corepack pnpm --filter @crm/api exec vitest run ./test/nonfunc/lead-pipeline.sla.spec.ts ./test/nonfunc/sql-review.sla.spec.ts ./test/nonfunc/batch-ops.capacity.spec.ts ./test/nonfunc/audit-traceability.spec.ts
```

If you need a full local runtime check, start local PostgreSQL and local Redis first, confirm `.env` points to `localhost`, then run:

```powershell
corepack pnpm dev
```

## Failure Log Locations

- API request logs: Vitest stdout includes structured `http_request_completed` JSON with `requestId`, `traceId`, route, status, and latency.
- Queue failures: inspect `WorkflowQueueService.listDeadLetters()` in the failing spec output or add a targeted assertion around dead-letter IDs.
- SLA failures: inspect the percentile assertion in `lead-pipeline.sla.spec.ts`; the arrays are measured in milliseconds and compare against the gate constants at the top of the file.
- SQL timeout failures: search for the generated `alertKey` pattern `sql-review-timeout:<sqlId>` in API logs and escalation tooling.
- Batch compensation failures: inspect the `manualReview` payload from `/migration/imports`; blocked rows include `code`, `rowNumber`, `severity`, and `suggestedAction`.
- Draft diff failures: inspect `/outreach/:taskId/revisions`; each revision includes `aiSuggestedContent`, `finalSentContent`, `editedBy`, optional reviewer metadata, `diffStatus`, and `createdAt`.

## Live Dependency Status

The current deterministic harness does not require live PostgreSQL or Redis because the application test module uses in-memory services for these workflows. Live dependency validation is therefore not claimed here. If a future implementation switches these specs to real persistence or BullMQ, blocked checks should be reported as blocked until local PostgreSQL and local Redis are running and reachable.
