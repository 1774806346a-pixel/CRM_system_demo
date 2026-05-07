# Field Ops Console UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the approved Field Ops Console visual design to the existing CRM web app without changing product behavior.

**Architecture:** Add one global CSS file for design tokens, layout primitives, and responsive utilities, then refactor existing React components to consume semantic class names instead of inline styles. Keep routes, auth, API calls, and tests stable.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library, plain CSS.

---

## File Structure

- Create: `apps/web/src/styles/field-ops-console.css`
  - Owns design tokens, app shell, card primitives, buttons, forms, responsive grids, and page helper classes.
- Modify: `apps/web/src/main.tsx`
  - Imports the global CSS once.
- Modify: `apps/web/src/app/layouts/main-layout.tsx`
  - Replaces inline shell styles with Field Ops Console classes and adds operational metadata surfaces.
- Modify: `apps/web/src/app/router.tsx`
  - Replaces account/logout inline styles with command header classes while preserving test text.
- Modify: `apps/web/src/features/auth/login-page.tsx`
  - Restyles login as a designed Field Ops entry screen while preserving labels and default credentials.
- Modify: `apps/web/src/pages/lead-center.page.tsx`
  - Adds page hero and responsive grid classes.
- Modify: `apps/web/src/features/leads/lead-list.tsx`
  - Restyles filters and lead cards.
- Modify: `apps/web/src/features/leads/lead-detail-drawer.tsx`
  - Restyles detail panel and action buttons.
- Modify: `apps/web/src/pages/sales-workspace.page.tsx`
  - Adds command surface classes around queue, composer, sequence, SQL review, and recovery signal.
- Test: `apps/web/src/App.test.tsx`
  - Keep existing assertions unless class changes require an additional smoke assertion for shell text.

---

### Task 1: Global Field Ops Styling Foundation

**Files:**
- Create: `apps/web/src/styles/field-ops-console.css`
- Modify: `apps/web/src/main.tsx`

- [x] **Step 1: Add the CSS import test expectation**

Run the existing integration test before implementation to record the current baseline:

```powershell
corepack pnpm --filter @crm/web test:int
```

Expected: PASS before visual work, proving behavior is already covered.

- [x] **Step 2: Create the global CSS file**

Create `apps/web/src/styles/field-ops-console.css` with Field Ops tokens and primitives:

```css
:root {
  color: #17202b;
  background: #eef3f1;
  font-family: "Aptos", "Segoe UI", sans-serif;
  --ops-ink: #17202b;
  --ops-ink-2: #223044;
  --ops-bg: #eef3f1;
  --ops-surface: #fbf7ee;
  --ops-card: #fffdf8;
  --ops-line: #d6dfda;
  --ops-muted: #69756f;
  --ops-text: #17202b;
  --ops-accent: #6bc3b0;
  --ops-accent-strong: #2b8f80;
  --ops-warning: #d99a3f;
  --ops-danger: #c65f58;
  --ops-shadow: 0 24px 60px rgba(23, 32, 43, 0.12);
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, rgba(107, 195, 176, 0.28), transparent 34rem),
    linear-gradient(135deg, #eef3f1 0%, #e7eeec 48%, #f7efe0 100%);
}

button,
input,
select,
textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.ops-card {
  border: 1px solid var(--ops-line);
  border-radius: 24px;
  background: rgba(255, 253, 248, 0.92);
  box-shadow: 0 12px 34px rgba(23, 32, 43, 0.08);
}

.ops-button {
  border: 0;
  border-radius: 999px;
  padding: 10px 16px;
  background: var(--ops-ink);
  color: #fffdf8;
  font-weight: 700;
}

.ops-button-secondary {
  border: 1px solid var(--ops-line);
  border-radius: 999px;
  padding: 10px 16px;
  background: #fffdf8;
  color: var(--ops-ink);
  font-weight: 700;
}
```

- [x] **Step 3: Import the CSS**

Modify `apps/web/src/main.tsx`:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./styles/field-ops-console.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [x] **Step 4: Verify foundation**

Run:

```powershell
corepack pnpm --filter @crm/web lint
corepack pnpm --filter @crm/web test:int
```

Expected: both commands exit 0.

---

### Task 2: App Shell and Navigation

**Files:**
- Modify: `apps/web/src/app/layouts/main-layout.tsx`
- Modify: `apps/web/src/app/router.tsx`
- Modify: `apps/web/src/styles/field-ops-console.css`

- [x] **Step 1: Preserve current behavior with an integration baseline**

Run:

```powershell
corepack pnpm --filter @crm/web test:int
```

Expected: PASS before shell changes.

- [x] **Step 2: Refactor `MainLayout` to semantic classes**

Keep the same props and navigation labels. Replace inline layout with an `.ops-shell`, `.ops-rail`, `.ops-nav-button`, `.ops-main`, and `.ops-status-pill` structure. Preserve these visible strings: `Revenue Workflow`, `API Base:`, `Mode:`, and `Health:`.

- [x] **Step 3: Refactor authenticated header in `router.tsx`**

Replace the inline `<div style={{ display: "flex"... }}>` wrapper with `className="ops-command-bar"`. Keep the exact visible text `当前登录：{name}` and button text `退出登录`.

- [x] **Step 4: Add shell CSS**

Add CSS classes for:

```css
.ops-shell
.ops-rail
.ops-brand
.ops-nav
.ops-nav-button
.ops-nav-button.is-active
.ops-main
.ops-system-strip
.ops-status-pill
.ops-command-bar
.ops-user-chip
```

Required visual behavior:
- Rail background is `var(--ops-ink)`.
- Active nav uses `var(--ops-accent)`.
- Main canvas has generous padding and max-width readable layout.
- Mobile switches to one column.

- [x] **Step 5: Verify shell**

Run:

```powershell
corepack pnpm --filter @crm/web lint
corepack pnpm --filter @crm/web test:int
```

Expected: both commands exit 0, and the test still finds `Lead Center`, `API Base:`, `Health: ok`, `当前登录：Local Developer`, and `退出登录`.

---

### Task 3: Login Entry Screen

**Files:**
- Modify: `apps/web/src/features/auth/login-page.tsx`
- Modify: `apps/web/src/styles/field-ops-console.css`

- [x] **Step 1: Preserve login behavior with a baseline**

Run:

```powershell
corepack pnpm --filter @crm/web test:int
```

Expected: PASS before login restyle.

- [x] **Step 2: Restyle login page**

Replace inline styles with semantic classes:

```tsx
<main className="ops-login-screen">
  <section className="ops-login-panel ops-card">
    <p className="ops-eyebrow">LOCAL REVENUE OPS</p>
    <h1>登录工作台</h1>
    <p>本地开发默认账号已启用；生产环境预留 SSO 接口位。</p>
    ...
  </section>
  <aside className="ops-login-brief ops-card">
    ...
  </aside>
</main>
```

Keep the labels `邮箱`, `密码`, button text `登录`, loading text `登录中...`, and default credentials visible.

- [x] **Step 3: Add login CSS**

Add CSS classes for:

```css
.ops-login-screen
.ops-login-panel
.ops-login-brief
.ops-form
.ops-field
.ops-input
.ops-eyebrow
```

Required visual behavior:
- Login screen uses two-column composition on desktop.
- Login panel has warm card background.
- Brief panel uses dark graphite background and sea-green highlights.
- Mobile stacks panels.

- [x] **Step 4: Verify login**

Run:

```powershell
corepack pnpm --filter @crm/web test:int
```

Expected: exit 0 and `登录工作台` remains discoverable.

---

### Task 4: Lead Center Work Surface

**Files:**
- Modify: `apps/web/src/pages/lead-center.page.tsx`
- Modify: `apps/web/src/features/leads/lead-list.tsx`
- Modify: `apps/web/src/features/leads/lead-detail-drawer.tsx`
- Modify: `apps/web/src/styles/field-ops-console.css`

- [x] **Step 1: Capture baseline**

Run:

```powershell
corepack pnpm --filter @crm/web test:int
```

Expected: PASS before changes.

- [x] **Step 2: Restyle `LeadCenterPage`**

Wrap content with:

```tsx
<section className="ops-page">
  <div className="ops-page-hero ops-card">
    <div>
      <p className="ops-eyebrow">LEAD ROUTING</p>
      <h2>Lead Center</h2>
      <p>当前 API 地址：{props.apiBaseUrl}</p>
    </div>
    <button type="button" onClick={handleCreateLead} className="ops-button">
      新增演示线索
    </button>
  </div>
  <div className="ops-two-column">
    ...
  </div>
</section>
```

- [x] **Step 3: Restyle `LeadList`**

Use card/list classes and preserve all controls:

```tsx
<section className="ops-card ops-panel">
  <div className="ops-filter-row">...</div>
  <ul className="ops-list">...</ul>
</section>
```

Each lead button should use `className={props.selectedLeadId === lead.id ? "ops-record-card is-selected" : "ops-record-card"}`.

- [x] **Step 4: Restyle `LeadDetailDrawer`**

Use `ops-card ops-panel ops-detail-panel`, `ops-meta-list`, and `ops-action-row` classes. Keep the existing action button texts.

- [x] **Step 5: Verify Lead Center**

Run:

```powershell
corepack pnpm --filter @crm/web lint
corepack pnpm --filter @crm/web test:int
```

Expected: both commands exit 0.

---

### Task 5: Sales Workspace Work Surface

**Files:**
- Modify: `apps/web/src/pages/sales-workspace.page.tsx`
- Modify: `apps/web/src/styles/field-ops-console.css`

- [x] **Step 1: Capture baseline**

Run:

```powershell
corepack pnpm --filter @crm/web test:e2e:smoke
```

Expected: PASS before changes.

- [x] **Step 2: Restyle `SalesWorkspacePage`**

Wrap the page with `.ops-page`, add `.ops-page-hero`, replace inline grid wrappers with `.ops-two-column` and `.ops-three-column`, and style send/recovery signals with `.ops-signal-card`.

Keep visible workflow text:
- `Sales Workspace`
- `当前队列：`
- `执行发送`
- `提交 SQL`
- `已创建商机：`
- `当前销售回补队列：`

- [x] **Step 3: Add workspace CSS**

Add classes:

```css
.ops-page
.ops-page-hero
.ops-two-column
.ops-three-column
.ops-panel
.ops-filter-row
.ops-list
.ops-record-card
.ops-record-card.is-selected
.ops-detail-panel
.ops-meta-list
.ops-action-row
.ops-signal-card
```

Required responsive behavior:
- Two- and three-column grids collapse below 900px.
- Action rows wrap instead of overflowing.

- [x] **Step 4: Verify workspace**

Run:

```powershell
corepack pnpm --filter @crm/web lint
corepack pnpm --filter @crm/web test:e2e:smoke
```

Expected: both commands exit 0.

---

### Task 6: Final Verification and Plan Update

**Files:**
- Modify: `docs/superpowers/plans/2026-05-05-ai-crm-tob-revenue-workflow.md`
- Modify: `docs/superpowers/plans/2026-05-07-field-ops-console-ui-implementation.md`

- [x] **Step 1: Run full frontend verification**

Run:

```powershell
corepack pnpm --filter @crm/web lint
corepack pnpm --filter @crm/web build
corepack pnpm --filter @crm/web test:int
corepack pnpm --filter @crm/web test:e2e:smoke
```

Expected: all commands exit 0.

- [x] **Step 2: Verify dev server page**

If `dev-up.cmd` is already running, run:

```powershell
Invoke-WebRequest -UseBasicParsing http://localhost:5173 | Select-Object -ExpandProperty StatusCode
```

Expected: `200`.

- [x] **Step 3: Mark this UI plan complete**

Only after Step 1 and Step 2 pass, change every unchecked checkbox in this file to checked.

- [x] **Step 4: Mark the parent plan UI addendum complete**

Only after Step 1 and Step 2 pass, check the Field Ops Console UI addendum items in `docs/superpowers/plans/2026-05-05-ai-crm-tob-revenue-workflow.md`.
