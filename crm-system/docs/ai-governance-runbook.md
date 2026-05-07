# AI Governance Runbook

## Scope

This runbook covers prompt version control, offline evaluation, human review, and model drift handling for lead enrichment and lead scoring.

## Prompt Version Registry And Rollback

- Every production prompt must be registered with `promptKey`, immutable `version`, prompt body, changelog, creator, and active status.
- Only one version per `promptKey` may be active at a time.
- Rollback must record the previous active version, target version, requester, reason, and rollback timestamp.
- Rollback trigger examples: offline eval regression, elevated human override rate, drift alert, or incident commander decision.
- Local implementation entry points: `apps/api/src/modules/ai-governance/prompt-version-registry.ts` and compatibility export `apps/api/src/modules/ai/prompt-registry/prompt-version.entity.ts`.

## Offline Evaluation

- Dataset: `apps/api/src/modules/ai/evals/datasets/lead-quality.dataset.json`.
- Evaluation dimensions: score consistency against an expected score band, and explanation usability against required explanation factors.
- Default quality gate: consistency pass rate must be at least `0.90`, explanation usability pass rate must be at least `0.85`, and no critical high-fit case may fail.
- Run focused local verification with the governance unit spec when DB is unavailable.
- Local implementation entry point: `apps/api/src/modules/ai/evals/eval-runner.ts`.

## Human Review Queue

- Low-confidence AI decisions must enter the human review queue when confidence is below `0.65`.
- Default owner: `revops-review@example.com`.
- SLA: review within 4 hours of queue entry.
- Escalation owner: `ai-governance-oncall@example.com`.
- Escalation rule: any pending review past `dueAt` becomes `escalated` and is assigned to the escalation owner.
- Review outcomes should update the linked AI evidence confirmation status as `confirmed` or `overridden` when persistence is wired to a live database.

## Model Drift Alert Threshold

- Mean score delta greater than `8` points versus the accepted baseline triggers an alert.
- Consistency pass-rate drop greater than `0.10` triggers an alert.
- Explanation usability drop greater than `0.10` triggers an alert.
- Alert response: freeze prompt/model rollout, route new low-confidence results to human review, compare eval case failures, then rollback prompt version if the regression is prompt-related.

## Local Environment Notes

- Use local PostgreSQL and local Redis only.
- Do not use Docker or containers as the development assumption.
- If local PostgreSQL or Redis is unavailable, run unit tests and mocks for governance services and report live-DB limitations.
