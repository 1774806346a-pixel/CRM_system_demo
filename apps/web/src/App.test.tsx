import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

describe("App", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.pushState({}, "", "/");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("logs in, refreshes the session after a 401, and logs out", async () => {
    const lead = {
      id: "lead-auth-001",
      companyName: "Zeta Systems",
      contactName: "Qin Yue",
      score: 91,
      reviewState: "pending",
      matchedAccount: "acct_zeta",
      scoreExplanation: ["人工测试"],
      normalizedFields: {
        email: "qin.yue@zeta.example.com",
        phone: "13800138000",
        sourceChannel: "邮件"
      }
    };

    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const method = init?.method ?? "GET";
      const authorization = new Headers(init?.headers).get("Authorization");

      if (url.endsWith("/health")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ status: "ok" })
        };
      }

      if (url.endsWith("/auth/login") && method === "POST") {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            user: {
              id: "user_dev_local",
              email: "dev@crm.local",
              name: "本地开发者"
            },
            accessToken: "access-token-1",
            refreshToken: "refresh-token-1",
            accessTokenExpiresInSeconds: 60,
            refreshTokenExpiresInSeconds: 3600
          })
        };
      }

      if (url.endsWith("/auth/refresh") && method === "POST") {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            user: {
              id: "user_dev_local",
              email: "dev@crm.local",
              name: "本地开发者"
            },
            accessToken: "access-token-2",
            refreshToken: "refresh-token-2",
            accessTokenExpiresInSeconds: 60,
            refreshTokenExpiresInSeconds: 3600
          })
        };
      }

      if (url.endsWith("/auth/logout") && method === "POST") {
        return {
          ok: true,
          status: 201,
          json: async () => ({ success: true })
        };
      }

      if (url.endsWith("/leads")) {
        if (authorization === "Bearer access-token-1") {
          return {
            ok: false,
            status: 401,
            json: async () => ({ message: "expired" })
          };
        }

        return {
          ok: true,
          status: 200,
          json: async () => [lead]
        };
      }

      if (url.endsWith(`/leads/${lead.id}`)) {
        return {
          ok: true,
          status: 200,
          json: async () => lead
        };
      }

      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(screen.getByText("登录工作台")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("邮箱"), {
      target: { value: "dev@crm.local" }
    });
    fireEvent.change(screen.getByLabelText("密码"), {
      target: { value: "devpass123" }
    });
    fireEvent.click(screen.getByRole("button", { name: "登录" }));

    expect((await screen.findAllByRole("button", { name: "线索中心" }))[0]).toBeTruthy();
    expect(await screen.findByText("泽塔系统")).toBeTruthy();
    expect(screen.getAllByText(/接口地址：/).length).toBeGreaterThan(0);
    expect(screen.getByText("当前登录：本地开发者")).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText("健康状态：正常")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "销售工作台" }));
    expect(await screen.findByRole("heading", { name: "销售工作台" })).toBeTruthy();

    expect(
      fetchMock.mock.calls.some(
        ([input, init]) =>
          String(input).endsWith("/auth/refresh") && (init?.method ?? "GET").toUpperCase() === "POST"
      )
    ).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "退出登录" }));

    expect(await screen.findByText("登录工作台")).toBeTruthy();
  });
});
