import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { resetSqlReviewStore } from "../../src/features/sql/api";
import { SalesWorkspacePage } from "../../src/pages/sales-workspace.page";

afterEach(() => {
  cleanup();
  resetSqlReviewStore();
});

describe("SqlReviewWorkspace", () => {
  it("supports review, rejection, and opportunity creation flow", async () => {
    render(<SalesWorkspacePage />);

    expect(await screen.findByText("销售合格线索审核队列")).toBeTruthy();
    expect(screen.getByText("资格证据")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "提交销售合格线索" }));
    expect(await screen.findByText("新收入机会")).toBeTruthy();

    const createButtons = screen.getAllByRole("button", { name: "一键创建商机" });
    expect((createButtons[0] as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "通过审核" }));
    await waitFor(() => {
      expect((screen.getByRole("button", { name: "一键创建商机" }) as HTMLButtonElement).disabled).toBe(false);
    });

    fireEvent.click(screen.getByRole("button", { name: "一键创建商机" }));
    expect(await screen.findByText(/已创建商机：opp-from-sql-review-/)).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText("退回原因"), {
      target: { value: "信息不足" }
    });
    fireEvent.click(screen.getByRole("button", { name: "退回" }));
    expect(screen.getAllByText(/已退回/).length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(screen.getByText("当前销售回补队列：伽马补充审核证据")).toBeTruthy();
    });
  });

  it("requires a rejection reason before returning to sales queue", async () => {
    render(<SalesWorkspacePage />);

    expect((await screen.findAllByText("销售合格线索审核队列"))[0]).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "退回" }));

    expect(screen.getByText("退回必须填写原因")).toBeTruthy();
  });
});
