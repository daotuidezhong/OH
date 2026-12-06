"use client";

// TA 的计划（只读）：TA 分享过来的本周和下周，按天、按上午 / 下午 / 晚上列出来。做完的打勾划掉。

import { useState } from "react";
import { PLANNER_SLOTS, SLOT_LABELS, WEEKDAY_LABELS } from "../game/planner/planner";
import { sharedItemsAt, sharedWeekDates, type SharedPlan } from "./protocol";

type Props = { plan: SharedPlan | null; label: string; today: string; online: boolean; onClose: () => void };

function sentLabel(at: number) {
  const date = new Date(at);
  const sameDay = new Date().toDateString() === date.toDateString();
  const time = date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  return sameDay ? `今天 ${time}` : `${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
}

export default function PartnerPlanSheet({ plan, label, today, online, onClose }: Props) {
  const [week, setWeek] = useState(0);
  const dates = plan ? sharedWeekDates(plan, week) : [];
  const done = plan ? plan.items.filter((item) => !item.course && item.done && dates.includes(item.date)).length : 0;
  const tasks = plan ? plan.items.filter((item) => !item.course && dates.includes(item.date)).length : 0;
  return (
    <div className="study-sheet-layer" role="dialog" aria-modal="true" aria-label={`${label}的计划`} onPointerDown={onClose}>
      <section className="study-sheet" onPointerDown={(event) => event.stopPropagation()}>
        <header>
          <div>
            <h2>{label}的计划{plan?.week && week === 0 ? <small>第 {plan.week} 周</small> : null}</h2>
            <p>{plan ? `${online ? "实时同步" : `${label}不在，显示的是上次分享`} · 更新于 ${sentLabel(plan.sentAt)}${tasks ? ` · 待办完成 ${done}/${tasks}` : ""}` : `${label}进自习室后，${label}的计划会自动出现在这里`}</p>
          </div>
          {plan && (
            <nav aria-label="切换周">
              <button type="button" className={week === 0 ? "active" : ""} onClick={() => setWeek(0)}>本周</button>
              <button type="button" className={week === 1 ? "active" : ""} onClick={() => setWeek(1)}>下周</button>
            </nav>
          )}
          <button type="button" className="study-sheet-close" onClick={onClose} aria-label="关闭">×</button>
        </header>
        {plan ? (
          <div className="study-sheet-grid">
            <span />
            {dates.map((date) => (
              <b key={date} className={date === today ? "today" : ""}>{WEEKDAY_LABELS[new Date(`${date}T12:00:00`).getDay()]}<small>{Number(date.slice(5, 7))}/{Number(date.slice(8, 10))}</small></b>
            ))}
            {PLANNER_SLOTS.map((slot) => [
              <i key={slot}>{SLOT_LABELS[slot]}</i>,
              ...dates.map((date) => (
                <ul key={`${slot}-${date}`} className={date === today ? "today" : ""}>
                  {sharedItemsAt(plan, date, slot).map((item, index) => (
                    <li key={index} className={`planner-color-${item.color} ${item.done ? "done" : ""}`}>
                      {item.startTime && <time>{item.startTime}{item.endTime ? `–${item.endTime}` : ""}</time>}
                      <span>{item.done ? "✓ " : ""}{item.title}</span>
                      {item.course && <em>课</em>}
                    </li>
                  ))}
                </ul>
              )),
            ])}
          </div>
        ) : <p className="study-sheet-empty">还没有收到{label}的计划。</p>}
      </section>
    </div>
  );
}
