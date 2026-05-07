import type { Account360Record } from "../accounts/api";
import { toChineseText } from "../../lib/display-text";

export function ContactGraphPanel(props: { data: Account360Record }) {
  return (
    <section>
      <h4>联系人图谱</h4>
      <ul>
        {props.data.contacts.map((contact) => (
          <li key={contact.id}>
            {toChineseText(contact.fullName)} · {toChineseText(contact.roleLabel)}
          </li>
        ))}
      </ul>

      <h4>关键角色缺口</h4>
      <ul>
        {props.data.coverageGaps.map((gap) => (
          <li key={gap}>{toChineseText(gap)}</li>
        ))}
      </ul>

      <p>
        图谱版本 {props.data.contactGraphVersion} · 更新时间 {props.data.contactGraphUpdatedAt}
      </p>
    </section>
  );
}
