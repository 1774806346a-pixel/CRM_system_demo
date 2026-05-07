import { useEffect, useMemo, useState } from "react";
import { MainLayout } from "./layouts/main-layout";
import { AdminConsolePage } from "../pages/admin-console.page";
import { LeadCenterPage } from "../pages/lead-center.page";
import { Account360Page } from "../pages/account-360.page";
import { OpportunityHubPage } from "../pages/opportunity-hub.page";
import { RevenueInsightsPage } from "../pages/revenue-insights.page";
import { SalesWorkspacePage } from "../pages/sales-workspace.page";
import { LoginPage } from "../features/auth/login-page";
import { useAuth } from "../features/auth/auth-context";

interface RouterAppProps {
  apiBaseUrl: string;
  mode: string;
  healthStatus: string;
}

type AppPath =
  | "/"
  | "/login"
  | "/admin-console"
  | "/lead-center"
  | "/accounts/360"
  | "/sales-workspace"
  | "/opportunity-hub"
  | "/insights";

const protectedPaths: AppPath[] = [
  "/",
  "/admin-console",
  "/lead-center",
  "/accounts/360",
  "/sales-workspace",
  "/opportunity-hub",
  "/insights"
];

const businessDataPaths: AppPath[] = ["/", "/lead-center", "/accounts/360", "/sales-workspace", "/opportunity-hub"];

function navigate(path: AppPath) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function readPath(): AppPath {
  const pathname = window.location.pathname as AppPath;
  return pathname || "/";
}

function EmptyPage(props: { title: string; message: string }) {
  return (
    <section>
      <h2>{props.title}</h2>
      <p>{props.message}</p>
    </section>
  );
}

function canAccessPath(role: string | undefined, path: AppPath) {
  if (role === "RevOps" && businessDataPaths.includes(path)) {
    return false;
  }

  return true;
}

function AccessDeniedPage(props: { userName: string; pageName: string }) {
  return (
    <section>
      <h2>无权访问</h2>
      <p>{props.userName} 只能访问治理配置，不能查看 {props.pageName} 的业务数据。</p>
    </section>
  );
}

function pageNameForPath(path: AppPath) {
  switch (path) {
    case "/":
    case "/lead-center":
      return "线索中心";
    case "/accounts/360":
      return "客户 360";
    case "/sales-workspace":
      return "销售工作台";
    case "/opportunity-hub":
      return "商机中心";
    default:
      return "当前页面";
  }
}

export function RouterApp(props: RouterAppProps) {
  const auth = useAuth();
  const [path, setPath] = useState<AppPath>(readPath());
  const isAuthenticated = auth.status === "authenticated";

  useEffect(() => {
    const handlePopState = () => {
      setPath(readPath());
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (auth.status === "unauthenticated" && protectedPaths.includes(path)) {
      navigate("/login");
    }
  }, [auth.status, path]);

  useEffect(() => {
    if (isAuthenticated && path === "/login") {
      navigate("/lead-center");
    }
  }, [isAuthenticated, path]);

  const page = useMemo(() => {
    if (!isAuthenticated || path === "/login") {
      return <LoginPage onSuccess={() => navigate("/lead-center")} />;
    }

    if (!canAccessPath(auth.user?.role, path)) {
      return <AccessDeniedPage userName={auth.user?.name ?? "当前用户"} pageName={pageNameForPath(path)} />;
    }

    switch (path) {
      case "/":
      case "/lead-center":
        return <LeadCenterPage apiBaseUrl={props.apiBaseUrl} />;
      case "/admin-console":
        return <AdminConsolePage />;
      case "/accounts/360":
        return <Account360Page />;
      case "/sales-workspace":
        return <SalesWorkspacePage />;
      case "/opportunity-hub":
        return <OpportunityHubPage />;
      case "/insights":
        return <RevenueInsightsPage apiBaseUrl={props.apiBaseUrl} />;
      default:
        return <EmptyPage title="未找到页面" message="未找到对应页面。" />;
    }
  }, [auth.user?.name, auth.user?.role, isAuthenticated, path, props.apiBaseUrl]);

  if (auth.status === "bootstrapping") {
    return (
      <main style={{ padding: 24 }}>
        <h1>加载会话中...</h1>
      </main>
    );
  }

  if (!isAuthenticated || path === "/login") {
    return page;
  }

  return (
    <MainLayout
      currentPath={path}
      apiBaseUrl={props.apiBaseUrl}
      mode={props.mode}
      healthStatus={props.healthStatus}
      onNavigate={navigate}
    >
      <section>
        <div className="ops-command-bar">
          <p className="ops-user-chip">当前登录：{auth.user?.name}</p>
          <button
            type="button"
            className="ops-button-secondary"
            onClick={() => {
              void auth.logout().then(() => {
                navigate("/login");
              });
            }}
          >
            退出登录
          </button>
        </div>
        {page}
      </section>
    </MainLayout>
  );
}
