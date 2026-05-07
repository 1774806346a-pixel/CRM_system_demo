# Field Ops Console UI Design Spec

**Status:** Approved direction C, ready for implementation planning.

**Goal:** Turn the existing CRM web app into a high-signal revenue operations console that feels intentional, enterprise-grade, and useful during active sales work.

**Chosen Direction:** Field Ops Console.

---

## Design Intent

The UI should feel like a sales operations command surface rather than a generic admin dashboard. It should emphasize live queue state, account movement, AI review confidence, and operational readiness.

Visual qualities:
- Dark graphite navigation rail for focus and authority.
- Warm off-white and blue-gray workspace surfaces instead of flat white.
- Sea-green action/status color for approved, healthy, and ready states.
- Amber and coral accents for review, risk, and blocked work.
- Dense but breathable cards, with rounded panels and strong hierarchy.
- Compact operational language: queue, signal, readiness, SLA, routing, review.

---

## Scope

Implement a visual redesign only. Preserve existing routes, data fetching, auth behavior, API contracts, and user-visible workflows.

Routes in scope:
- `/login`
- `/lead-center`
- `/accounts/360`
- `/sales-workspace`
- `/opportunity-hub`
- `/insights`
- `/admin-console`

Primary implementation targets:
- Global CSS tokens and reusable utility classes.
- Main app shell and navigation.
- Login screen.
- Key page-level surfaces for Lead Center and Sales Workspace.
- Shared cards, buttons, forms, badges, and responsive grid behavior.

---

## Non-Goals

- Do not change backend APIs.
- Do not add Docker usage.
- Do not change database or Redis configuration.
- Do not rewrite routing.
- Do not introduce a component library dependency.
- Do not change auth semantics or role access rules.

---

## Information Architecture

The shell should expose three layers:

1. Navigation rail: product identity, active route, route list, environment status.
2. Command header: current user, API health, mode, logout action.
3. Workspace canvas: page content arranged as operational cards and grids.

The navigation labels can stay in English for current test compatibility, but the surrounding helper copy may use Chinese.

---

## Visual System

CSS variables:

```css
:root {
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
```

Layout rules:
- Desktop uses a fixed-width rail and flexible content canvas.
- Tablet/mobile collapses to a single-column app shell with horizontal nav wrapping.
- Cards use subtle borders, warm backgrounds, and shadows only where hierarchy matters.
- Buttons must remain native `<button>` elements for accessibility and test stability.

---

## Acceptance Criteria

- Existing auth integration test still finds `登录工作台`, `Lead Center`, `API Base:`, `Health: ok`, `当前登录：Local Developer`, and `退出登录`.
- Frontend TypeScript lint passes.
- Frontend build passes.
- Smoke E2E tests pass.
- The app remains usable at `localhost:5173` after `dev-up.cmd`.
- The UI visibly matches Field Ops Console: dark rail, operational header, warm canvas, sea-green primary actions, card-based work surfaces.

---

## Self-Review

Spec coverage is intentionally limited to visual implementation and preserves current behavior. The scope avoids backend, Docker, auth, and routing changes. Acceptance criteria include both automated checks and visual direction checks so workers do not optimize only for tests.
