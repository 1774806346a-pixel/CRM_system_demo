import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Account360Page } from "../../src/pages/account-360.page";

describe("Account360Page", () => {
  it("shows aggregate cards, gaps, timeline, and workspace jump link", async () => {
    render(<Account360Page />);

    expect(await screen.findByText("艾科咨询")).toBeTruthy();
    expect(screen.getByText("线索")).toBeTruthy();
    expect(screen.getByText("销售合格线索")).toBeTruthy();
    expect(screen.getByText("商机")).toBeTruthy();
    expect(screen.getByText("关键角色缺口")).toBeTruthy();
    expect(screen.getByText("采购负责人")).toBeTruthy();

    const jumpLink = screen.getByRole("link", { name: "前往销售工作台发起触达" });
    expect(jumpLink.getAttribute("href")).toContain("/sales-workspace?accountId=acct_dev_001&leadId=lead_dev_001");
  });
});
