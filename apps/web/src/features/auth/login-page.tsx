import { useState } from "react";
import { useAuth } from "./auth-context";

interface LoginPageProps {
  onSuccess: () => void;
}

export function LoginPage(props: LoginPageProps) {
  const auth = useAuth();
  const [email, setEmail] = useState("dev@crm.local");
  const [password, setPassword] = useState("devpass123");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    try {
      await auth.login(email, password);
      props.onSuccess();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="ops-login-screen">
      <section className="ops-login-panel ops-card">
        <p className="ops-eyebrow">本地收入运营</p>
        <h1>登录工作台</h1>
        <p>本地开发默认账号已启用；生产环境预留 SSO 接口位。</p>
        <form className="ops-form" onSubmit={handleSubmit}>
          <label className="ops-field">
            邮箱
            <input className="ops-input" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="ops-field">
            密码
            <input
              className="ops-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button className="ops-button" type="submit" disabled={submitting}>
            {submitting ? "登录中..." : "登录"}
          </button>
        </form>
        {auth.error ? <p role="alert">登录失败：{auth.error}</p> : null}
      </section>
      <aside className="ops-login-brief ops-card">
        <p className="ops-eyebrow">销售作战台</p>
        <h2>开发账号</h2>
        <p>dev@crm.local / devpass123</p>
      </aside>
    </main>
  );
}
