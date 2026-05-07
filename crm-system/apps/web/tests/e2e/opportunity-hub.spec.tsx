import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OpportunityHubPage } from "../../src/pages/opportunity-hub.page";

describe("OpportunityHubPage", () => {
  it("creates an opportunity from SQL and moves it through the pipeline board", async () => {
    render(<OpportunityHubPage />);

    expect(await screen.findByText("管道看板")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "从销售合格线索创建商机" }));
    expect((await screen.findAllByText(/来自 sql-review-001 的商机/))[0]).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "来自 sql-review-001 的商机 移至 需求确认" })
    );

    expect(await screen.findByText("需求确认")).toBeTruthy();
    expect(await screen.findByText(/需求已确认/)).toBeTruthy();
    expect((await screen.findAllByText("当前阶段：需求确认")).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "来自 sql-review-001 的商机 移至 方案阶段" }));

    expect((await screen.findAllByText("当前阶段：方案阶段")).length).toBeGreaterThan(0);
    expect(await screen.findByText(/方案已发送/)).toBeTruthy();
  });
});
