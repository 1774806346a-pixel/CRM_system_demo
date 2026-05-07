import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LeadCenterPage } from "../../src/pages/lead-center.page";

describe("LeadCenterPage", () => {
  it("shows list, opens detail, and exposes rerun actions", async () => {
    render(<LeadCenterPage apiBaseUrl="http://localhost:3000" />);

    expect(await screen.findByText("艾科咨询")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /艾科咨询/i }));

    expect(await screen.findByText("匹配账户：acct_dev_001")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "手动重跑匹配" }));
    expect(await screen.findByText("匹配账户：acct_dev_001-rerun")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "手动重跑评分" }));
    expect(await screen.findByText(/人工重跑/)).toBeTruthy();
  });

  it("shows allocation after creating a new demo lead", async () => {
    render(<LeadCenterPage apiBaseUrl="http://localhost:3000" />);

    fireEvent.click((await screen.findAllByRole("button", { name: "新增演示线索" }))[0]);

    expect(await screen.findByText("新收入机会")).toBeTruthy();
    expect(await screen.findByText("匹配账户：manual-review-queue")).toBeTruthy();
  });
});
