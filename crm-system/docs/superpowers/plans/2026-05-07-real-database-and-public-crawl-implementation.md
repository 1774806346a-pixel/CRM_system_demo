# Real Database And Public Crawl Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 CRM 从演示内存数据推进到真实 PostgreSQL 持久化，并提供安全的公开网页采集候选数据入口。

**Architecture:** 第一阶段采用 Prisma 持久化仓储作为真实数据源，并保留现有服务的内存读缓存以降低同步改异步的连锁风险。第二阶段将 CSV/Excel 导入结果写入 Prisma 核心表。第三阶段新增公开网页采集器，只采集允许访问的公开企业信息，先进入人工审核候选区，再写入 CRM 核心表。

**Tech Stack:** `TypeScript`、`NestJS`、`Prisma`、`PostgreSQL`、`Vitest`、`Supertest`、`pnpm`。

---

### Task 1: Lead 真实落库第一切片

**Files:**
- Create: `apps/api/src/modules/database/prisma.service.ts`
- Modify: `apps/api/src/app.module.ts`
- Modify: `apps/api/src/modules/lead/lead.service.ts`
- Test: `apps/api/test/lead-persistence.int.spec.ts`
- Update: `docs/superpowers/plans/2026-05-05-ai-crm-tob-revenue-workflow.md`

- [x] **Step 1: Write the failing test**

```ts
it("persists a newly created lead to PostgreSQL", async () => {
  const response = await request(app.getHttpServer())
    .post("/leads")
    .send({
      firstName: "真实",
      lastName: "客户",
      email: "real.customer@example.cn",
      companyName: "真实数据库客户",
      sourceChannel: "公开表单",
      sourceFingerprint: `lead-db-${Date.now()}`
    })
    .expect(201);

  const stored = await prisma.lead.findUnique({
    where: {
      tenantId_sourceFingerprint: {
        tenantId: "tenant-dev",
        sourceFingerprint: response.body.lead.sourceFingerprint
      }
    }
  });

  expect(stored?.companyName).toBe("真实数据库客户");
});
```

- [x] **Step 2: Run test to verify it fails**

Run: `corepack pnpm --filter @crm/api vitest run ./test/lead-persistence.int.spec.ts`

Expected: FAIL because `LeadService` stores new leads only in memory.

- [x] **Step 3: Add Prisma service**

Create a reusable Nest provider that extends `PrismaClient`, connects during module init, and disconnects on module destroy.

- [x] **Step 4: Persist LeadService create path**

After normalization and dedupe, write the new lead with `prisma.lead.create`. On startup, hydrate the service cache from `prisma.lead.findMany`.

- [x] **Step 5: Run test to verify it passes**

Run: `corepack pnpm --filter @crm/api vitest run ./test/lead-persistence.int.spec.ts`

Expected: PASS and the created lead is visible in PostgreSQL.

- [x] **Step 6: Run focused API verification**

Run: `corepack pnpm --filter @crm/api test:int`

Expected: all API integration tests pass or any failures are documented with exact next fixes.

### Task 2: CSV/Excel 导入写入真实数据库

**Files:**
- Modify: `apps/api/src/modules/migration/migration.service.ts`
- Modify: `apps/api/src/modules/migration/import-jobs/import-accounts.job.ts`
- Modify: `apps/api/src/modules/migration/import-jobs/import-leads.job.ts`
- Test: `apps/api/test/migration-persistence.int.spec.ts`
- Update: `docs/data-migration-playbook.md`

- [ ] **Step 1: Add failing test for committed import persistence**

Assert committed import rows appear in `Account`, `Contact`, `Lead`, and `Opportunity` Prisma tables.

- [ ] **Step 2: Implement commit-to-Prisma**

Replace commit-only memory maps with Prisma transactions. Keep dry-run fully non-mutating.

- [ ] **Step 3: Implement rollback journal**

Record created IDs per run and delete only records created by that run on rollback.

- [ ] **Step 4: Verify dry-run, commit, rollback**

Run migration tests and database smoke tests.

### Task 3: Safe public crawl candidate pipeline

**Files:**
- Create: `apps/api/src/modules/public-crawl/public-crawl.controller.ts`
- Create: `apps/api/src/modules/public-crawl/public-crawl.service.ts`
- Create: `apps/api/src/modules/public-crawl/public-page-fetcher.ts`
- Create: `apps/api/src/modules/public-crawl/public-crawl.types.ts`
- Create: `apps/api/test/public-crawl.int.spec.ts`
- Create: `docs/public-crawl-policy.md`

- [ ] **Step 1: Add failing test for allowed public URL crawl**

Use a local test HTTP server serving simple HTML with company name, description, and contact email.

- [ ] **Step 2: Enforce safety policy**

Reject non-HTTP(S), localhost/private IP in production mode, login pages, and URLs blocked by robots metadata when detectable.

- [ ] **Step 3: Extract candidate records**

Parse title, meta description, visible text snippets, canonical URL, emails, and crawl timestamp into candidate objects.

- [ ] **Step 4: Store candidates for manual review**

Write candidates to a review store/table instead of directly creating CRM records.

- [ ] **Step 5: Promote approved candidates**

Add an endpoint that turns approved candidate companies into `Account` and optional `Lead` records through Prisma.

### Task 4: Frontend connect-to-real-data pass

**Files:**
- Modify: `apps/web/src/features/leads/api.ts`
- Modify: `apps/web/src/features/accounts/api.ts`
- Modify: `apps/web/src/features/sql/api.ts`
- Modify: `apps/web/src/features/opps/api.ts`
- Test: `apps/web/tests/e2e/main-revenue-workflow.spec.tsx`

- [ ] **Step 1: Add failing web test against live API mode**

Verify a created lead remains visible after page reload/API refetch.

- [ ] **Step 2: Remove local fallback for production paths**

Keep fallback only for explicit test/offline mode.

- [ ] **Step 3: Verify user flow**

Run web integration and E2E smoke tests.

---

## Self-Review

- Spec coverage: Covers real database persistence, CSV/Excel import persistence, safe public crawl, and frontend real-data consumption.
- Placeholder scan: No `TBD` or unbounded implementation instructions remain.
- Type consistency: Uses existing `Lead`, `Account`, `Contact`, `SqlRecord`, and `Opportunity` Prisma models from `apps/api/prisma/schema.prisma`.
