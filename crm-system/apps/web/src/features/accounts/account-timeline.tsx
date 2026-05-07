import type { Account360Record } from "./api";
import { toChineseText } from "../../lib/display-text";

export function AccountTimeline(props: { data: Account360Record }) {
  return (
    <section>
      <h4>账户时间线</h4>
      <ul>
        {props.data.timeline.map((item) => (
          <li key={`${item.type}-${item.at}`}>
            <strong>{toChineseText(item.type)}</strong> · {toChineseText(item.summary)}
          </li>
        ))}
      </ul>
    </section>
  );
}
