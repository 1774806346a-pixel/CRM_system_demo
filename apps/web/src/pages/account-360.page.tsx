import { useEffect, useState } from "react";
import { AccountOverview } from "../features/accounts/account-overview";
import { fetchAccount360, type Account360Record } from "../features/accounts/api";
import { AccountTimeline } from "../features/accounts/account-timeline";
import { ContactGraphPanel } from "../features/contacts/contact-graph-panel";

export function Account360Page() {
  const [data, setData] = useState<Account360Record | null>(null);

  useEffect(() => {
    fetchAccount360("http://localhost:3000").then(setData);
  }, []);

  if (!data) {
    return <p>正在加载客户数据...</p>;
  }

  const workspaceHref = `/sales-workspace?accountId=${data.account.id}&leadId=${data.leads[0]?.id ?? ""}`;

  return (
    <section>
      <h2>客户 360</h2>
      <p>本地联动参数：accountId={data.account.id} / leadId={data.leads[0]?.id ?? "n/a"}</p>
      <AccountOverview data={data} />
      <AccountTimeline data={data} />
      <ContactGraphPanel data={data} />
      <a href={workspaceHref}>前往销售工作台发起触达</a>
    </section>
  );
}
