# Multitenancy

## Foundation Behavior

The Foundation phase uses application-level tenant filtering. Requests may provide `X-Tenant-Id`; when omitted, the API falls back to `tenant-dev` for local development and existing smoke tests.

Tenant context is injected per request by `TenantContextMiddleware`, stored in `TenantContextStore`, and consumed through `TenantQueryService`. Query paths should use the helper rather than hand-written tenant checks so reads, dedupe keys, and future Prisma `where` clauses include the active tenant consistently.

## Data Model Rules

Core revenue tables carry `tenantId` and tenant-prefixed indexes for common reads. Identity fields that can repeat across tenants must be tenant-scoped:

- `Account`: `tenantId + normalizedNameHash`, `tenantId + domain`
- `Lead`: `tenantId + sourceFingerprint`
- Workflow tables: tenant-prefixed indexes for status, account, lead, owner, stream, or date queries

New tables that contain customer business data must include `tenantId` unless they are static reference data shared by all tenants.

## Phase 2+ Production Enablement

Before enabling production multi-tenant isolation, complete these gates:

- Require `X-Tenant-Id` from authenticated tenant membership instead of allowing the `tenant-dev` fallback.
- Backfill and verify `tenantId` on all historical rows before relaxing any import tooling.
- Enable database-level isolation for PostgreSQL, preferably row-level security policies using the request tenant session setting.
- Add tenant-aware audit review queries and alerting for cross-tenant 404/403 spikes.
- Run live local PostgreSQL migration verification and cross-tenant API tests against a cloned staging dataset.

Local development must continue to use local PostgreSQL and local Redis only. Do not add Docker or container assumptions to the multitenancy workflow.
