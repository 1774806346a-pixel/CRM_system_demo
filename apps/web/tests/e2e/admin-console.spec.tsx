import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RouterApp } from "../../src/app/router";
import { AuthProvider } from "../../src/features/auth/auth-context";
import { writeStoredSession } from "../../src/features/auth/auth-storage";
import { AdminConsolePage } from "../../src/pages/admin-console.page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.pushState({}, "", "/");
});

describe("AdminConsolePage", () => {
  it("renders readonly governance details and supports preview, approval, publish, and rollback", async () => {
    render(<AdminConsolePage />);

    expect(screen.getByText("市场合格线索/销售合格线索口径")).toBeTruthy();
    expect(screen.getByText("退回原因枚举")).toBeTruthy();
    expect(screen.getByText("服务时限阈值")).toBeTruthy();
    expect(screen.getByText("提示词版本")).toBeTruthy();
    expect(screen.getByText("冲突队列")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("理想客户画像 评分权重"), {
      target: { value: "45" }
    });
    fireEvent.change(screen.getByLabelText("华东区中小企业 路由"), {
      target: { value: "revops-pod-b" }
    });
    fireEvent.change(screen.getByLabelText("企业微信字段映射"), {
      target: { value: "owner_wecom" }
    });

    fireEvent.click(screen.getByRole("button", { name: "生成发布预览" }));

    expect(await screen.findByText("评分权重：理想客户画像 45%")).toBeTruthy();
    expect(screen.getByText("路由规则：华东区中小企业 -> revops-pod-b")).toBeTruthy();
    expect(screen.getByText("字段映射：wechat_owner -> owner_wecom")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "批准冲突 cl-204" }));
    expect(screen.getByText("已批准")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("变更备注"), {
      target: { value: "收入运营调整评分与路由规则。" }
    });
    fireEvent.click(screen.getByRole("button", { name: "发布配置" }));

    expect(await screen.findByText("当前线上版本：release-2026-05-06-01")).toBeTruthy();
    expect(screen.getByText("最近一次发布备注：收入运营调整评分与路由规则。")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "回滚到 release-2026-04-30-02" }));
    expect(await screen.findByText("当前线上版本：release-2026-04-30-02")).toBeTruthy();
  });

  it("mounts through the router when the admin route is opened", async () => {
    writeStoredSession({
      user: {
        id: "user_revops_admin",
        email: "revops@crm.local",
        name: "收入运营管理员",
        role: "RevOps"
      },
      accessToken: "access-token-admin",
      refreshToken: "refresh-token-admin",
      accessTokenExpiresInSeconds: 60,
      refreshTokenExpiresInSeconds: 3600
    });
    window.history.pushState({}, "", "/admin-console");

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

        if (url.endsWith("/auth/me")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ ok: true })
          };
        }

        if (url.endsWith("/auth/logout")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ ok: true })
          };
        }

        throw new Error(`Unexpected request: ${url}`);
      })
    );

    render(
      <AuthProvider apiBaseUrl="http://localhost:3000">
        <RouterApp apiBaseUrl="http://localhost:3000" mode="test" healthStatus="healthy" />
      </AuthProvider>
    );

    expect(await screen.findByRole("heading", { name: "管理控制台" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "管理控制台" })).toBeTruthy();
  });

  it("allows RevOps governance operations but blocks business data navigation", async () => {
    writeStoredSession({
      user: {
        id: "user_revops_governance",
        email: "revops@crm.local",
        name: "收入运营治理",
        role: "RevOps"
      },
      accessToken: "access-token-revops",
      refreshToken: "refresh-token-revops",
      accessTokenExpiresInSeconds: 60,
      refreshTokenExpiresInSeconds: 3600
    });
    window.history.pushState({}, "", "/admin-console");

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

        if (url.endsWith("/auth/me")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ ok: true })
          };
        }

        if (url.endsWith("/auth/logout")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ ok: true })
          };
        }

        throw new Error(`Unexpected request: ${url}`);
      })
    );

    render(
      <AuthProvider apiBaseUrl="http://localhost:3000">
        <RouterApp apiBaseUrl="http://localhost:3000" mode="test" healthStatus="healthy" />
      </AuthProvider>
    );

    expect(await screen.findByRole("heading", { name: "管理控制台" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "生成发布预览" }));
    expect(await screen.findAllByText("评分权重：理想客户画像 40%")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "线索中心" }));

    expect(await screen.findByRole("heading", { name: "无权访问" })).toBeTruthy();
    expect(screen.getByText("收入运营治理 只能访问治理配置，不能查看 线索中心 的业务数据。")).toBeTruthy();
    expect(screen.queryByText("艾科咨询")).toBeNull();
  });
});
