import type { ReactNode } from "react";

interface MainLayoutProps {
  currentPath: string;
  apiBaseUrl: string;
  mode: string;
  healthStatus: string;
  onNavigate: (
    path:
      | "/admin-console"
      | "/lead-center"
      | "/accounts/360"
      | "/sales-workspace"
      | "/opportunity-hub"
      | "/insights"
  ) => void;
  children: ReactNode;
}

const navItems = [
  { path: "/admin-console", label: "管理控制台" },
  { path: "/lead-center", label: "线索中心" },
  { path: "/accounts/360", label: "客户 360" },
  { path: "/sales-workspace", label: "销售工作台" },
  { path: "/opportunity-hub", label: "商机中心" },
  { path: "/insights", label: "经营洞察" }
] as const;

function formatMode(mode: string) {
  switch (mode) {
    case "LOCAL":
      return "本地模式";
    case "FIELD":
      return "现场模式";
    case "test":
      return "测试模式";
    default:
      return mode;
  }
}

function formatHealthStatus(status: string) {
  switch (status) {
    case "loading":
      return "加载中";
    case "ok":
    case "healthy":
      return "正常";
    case "unreachable":
      return "无法连接";
    case "unknown":
      return "未知";
    default:
      return status;
  }
}

export function MainLayout(props: MainLayoutProps) {
  return (
    <div className="ops-shell">
      <aside className="ops-rail">
        <div className="ops-brand">
          <p className="ops-eyebrow">销售作战台</p>
          <h1>收入工作流</h1>
          <p>实时队列、客户信号与销售动作的运营指挥台。</p>
        </div>

        <nav className="ops-nav" aria-label="收入工作流导航">
          {navItems.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => props.onNavigate(item.path)}
              className={item.path === props.currentPath ? "ops-nav-button is-active" : "ops-nav-button"}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="ops-system-strip" aria-label="系统状态">
          <span className="ops-status-pill">接口地址：{props.apiBaseUrl}</span>
          <span className="ops-status-pill">运行模式：{formatMode(props.mode)}</span>
          <span className="ops-status-pill">健康状态：{formatHealthStatus(props.healthStatus)}</span>
        </div>
      </aside>

      <main className="ops-main">{props.children}</main>
    </div>
  );
}
