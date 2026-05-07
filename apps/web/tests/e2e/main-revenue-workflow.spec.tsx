import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAIN_REVENUE_WORKFLOW_SEED,
  MAIN_REVENUE_WORKFLOW_SMOKE_ONLY
} from "../../../api/test/fixtures/main-workflow.seed";
import { resetSqlReviewStore } from "../../src/features/sql/api";
import { LeadCenterPage } from "../../src/pages/lead-center.page";
import { OpportunityHubPage } from "../../src/pages/opportunity-hub.page";
import { RevenueInsightsPage } from "../../src/pages/revenue-insights.page";
import { SalesWorkspacePage } from "../../src/pages/sales-workspace.page";

afterEach(() => {
  cleanup();
  resetSqlReviewStore();
  vi.restoreAllMocks();
});

describe("Main revenue workflow smoke", () => {
  it("runs capture to opportunity and verifies attribution and funnel metrics", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("local smoke uses deterministic fallback fixtures"));

    expect(MAIN_REVENUE_WORKFLOW_SMOKE_ONLY).toBe("local-ci-smoke-only");

    render(<LeadCenterPage apiBaseUrl="http://localhost:3000" />);

    expect(await screen.findByText("艾科咨询")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /艾科咨询/ }));
    expect(
      await screen.findByText(
        (_, node) => node?.textContent === `匹配账户：${MAIN_REVENUE_WORKFLOW_SEED.accounts.primary.id}`
      )
    ).toBeTruthy();
    expect(screen.getByText("行业匹配")).toBeTruthy();
    expect(screen.getByText(`邮箱：${MAIN_REVENUE_WORKFLOW_SEED.leads.captured.normalizedEmail}`)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "新增演示线索" }));

    expect(await screen.findByText("新收入机会")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /新收入机会/ }));
    expect(
      await screen.findByText(
        (_, node) => node?.textContent === `匹配账户：${MAIN_REVENUE_WORKFLOW_SEED.routing.fallbackQueueName}`
      )
    ).toBeTruthy();

    cleanup();
    render(<SalesWorkspacePage />);

    expect(await screen.findByText("销售合格线索审核队列")).toBeTruthy();
    expect(screen.getByText("当前队列：艾科首触达")).toBeTruthy();
    expect(
      screen.getByText((_, node) => node?.textContent === `需求场景：${MAIN_REVENUE_WORKFLOW_SEED.sql.needScenario}`)
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "通过审核" }));
    await waitFor(() => {
      expect((screen.getByRole("button", { name: "一键创建商机" }) as HTMLButtonElement).disabled).toBe(false);
    });

    fireEvent.click(screen.getByRole("button", { name: "一键创建商机" }));
    expect(await screen.findByText(`已创建商机：${MAIN_REVENUE_WORKFLOW_SEED.opportunity.createdFromSqlId}`)).toBeTruthy();

    cleanup();
    render(<OpportunityHubPage />);

    expect(await screen.findByText("管道看板")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "从销售合格线索创建商机" }));
    expect((await screen.findAllByText(`来自 ${MAIN_REVENUE_WORKFLOW_SEED.sql.id} 的商机`))[0]).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", {
        name: `来自 ${MAIN_REVENUE_WORKFLOW_SEED.sql.id} 的商机 移至 需求确认`
      })
    );
    expect(await screen.findByText("需求已确认")).toBeTruthy();

    cleanup();
    render(<RevenueInsightsPage apiBaseUrl="http://localhost:3000" />);

    expect(await screen.findByRole("heading", { name: "经营洞察" })).toBeTruthy();
    expect(await screen.findByText("漏斗健康")).toBeTruthy();
    expect(screen.getByText("3 个来源")).toBeTruthy();
    expect(screen.getAllByText(MAIN_REVENUE_WORKFLOW_SEED.metrics.primarySourceLabel).length).toBeGreaterThan(0);
    expect(screen.getByText(`销售合格线索 ${MAIN_REVENUE_WORKFLOW_SEED.metrics.primarySourceSqlCount}`)).toBeTruthy();
    expect(screen.getByText(`商机 ${MAIN_REVENUE_WORKFLOW_SEED.metrics.primarySourceOpportunityCount}`)).toBeTruthy();
  });
});
