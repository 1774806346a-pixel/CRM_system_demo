import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SalesWorkspacePage } from "../../src/pages/sales-workspace.page";

describe("SalesWorkspacePage", () => {
  it("shows queue, draft diff, nurture controls, and send state transitions", async () => {
    render(<SalesWorkspacePage />);

    expect(screen.getByText("销售工作队列")).toBeTruthy();
    expect(screen.getByText("触达编辑器")).toBeTruthy();
    expect(screen.getByText("培育序列")).toBeTruthy();

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "您好，这是销售修改后的触达内容。" }
    });
    expect(screen.getByText("已改写")).toBeTruthy();

    fireEvent.change(screen.getByDisplayValue("待审核发送"), {
      target: { value: "send-now" }
    });

    fireEvent.click(screen.getByRole("button", { name: "执行发送" }));
    expect(screen.getByText("当前发送状态：已发送")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "暂停序列" }));
    expect(screen.getByText("恢复序列")).toBeTruthy();
  });
});
