import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { RevenueInsightsPage } from "../../src/pages/revenue-insights.page";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("RevenueInsightsPage", () => {
  it("renders the default 30-day dashboard with funnel, ROI, and AI cost governance sections", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));

    render(React.createElement(RevenueInsightsPage, { apiBaseUrl: "http://localhost:3000" }));

    expect(await screen.findByRole("heading", { name: "经营洞察" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "近 30 天" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("漏斗健康")).toBeTruthy();
    expect(screen.getByText("来源效率")).toBeTruthy();
    expect(screen.getByText("账户层转化率")).toBeTruthy();
    expect(screen.getByText("投资回报概览")).toBeTruthy();
    expect(screen.getByText("智能成本治理")).toBeTruthy();

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
    });

    expect(fetchSpy.mock.calls.some((call) => String(call[0]).includes("rangeDays=30"))).toBe(true);
  });

  it("supports switching the time range and applying industry and source filters", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));

    render(React.createElement(RevenueInsightsPage, { apiBaseUrl: "http://localhost:3000" }));

    expect((await screen.findAllByText("内容获客"))[0]).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "近 7 天" }));
    fireEvent.change(screen.getByLabelText("行业"), {
      target: { value: "制造业" }
    });
    fireEvent.change(screen.getByLabelText("来源"), {
      target: { value: "partner" }
    });

    await waitFor(() => {
      expect(screen.getAllByText("伙伴共销").length).toBeGreaterThan(0);
    });

    expect(screen.getByText("1 / 1 来源")).toBeTruthy();
    expect(screen.getByText("账户：德尔塔制造")).toBeTruthy();
    expect(fetchSpy.mock.calls.some((call) => String(call[0]).includes("rangeDays=7"))).toBe(true);
    expect(fetchSpy.mock.calls.some((call) => String(call[0]).includes(`industry=${encodeURIComponent("制造业")}`))).toBe(true);
    expect(fetchSpy.mock.calls.some((call) => String(call[0]).includes("source=partner"))).toBe(true);
  });
});
