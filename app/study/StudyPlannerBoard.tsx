"use client";

// 自习室墙上的计划板：两页——我的、TA 的。左右滑动（或点下面的标签）翻页，点一下打开：
// 我的那页打开原来的日程本（能编辑），TA 的那页打开只读的“TA 的计划”。
// 纸上的内容画在 canvas 上，颜色取自参考图里那块纸（暖光下的蜜桃色）。

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { PLANNER_SLOTS, visiblePlannerItems, weekDates, type PlannerColor, type PlannerState } from "../game/planner/planner";
import { sharedItemsAt, sharedWeekDates, type SharedPlan } from "./protocol";
import { place, PLANNER_BOARD, PLANNER_PAPER, PLANNER_TABS, point } from "./stageLayout";

export type BoardPage = "mine" | "partner";
type Bar = { color: PlannerColor; done: boolean };
type PageArt = { dates: string[]; bars: (date: string, slot: (typeof PLANNER_SLOTS)[number]) => Bar[]; empty: string | null };

const CANVAS_W = 460;
const CANVAS_H = 324;
const HEADER_H = 44;
const BARS_PER_CELL = 3;
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const SWIPE_PX = 36;

// 参考图里纸、格线、蜡笔条的颜色
const INK = { line: "rgba(205, 104, 66, .55)", text: "#9a3e24", weekend: "#c2445a", today: "rgba(255, 226, 180, .85)", todayEdge: "#e07a3c", faded: "rgba(150, 70, 40, .45)" };
const BAR_COLORS: Record<PlannerColor, string> = { berry: "#e07c93", orange: "#f39a3d", sage: "#9cbf7a", sky: "#7fb0d8", lilac: "#c08ad6", cream: "#f6c14e" };

function drawPage(context: CanvasRenderingContext2D, art: PageArt, today: string) {
  context.clearRect(0, 0, CANVAS_W, CANVAS_H);
  const columnWidth = CANVAS_W / 7;
  const rowHeight = (CANVAS_H - HEADER_H) / PLANNER_SLOTS.length;
  context.textAlign = "center";
  context.textBaseline = "middle";
  art.dates.forEach((date, index) => {
    const x = index * columnWidth;
    const weekday = new Date(`${date}T12:00:00`).getDay();
    if (date === today) {
      context.fillStyle = INK.today;
      context.fillRect(x + 2, 2, columnWidth - 4, CANVAS_H - 4);
      context.setLineDash([5, 4]);
      context.strokeStyle = INK.todayEdge;
      context.lineWidth = 2;
      context.strokeRect(x + 3, 3, columnWidth - 6, CANVAS_H - 6);
      context.setLineDash([]);
    }
    context.fillStyle = weekday === 0 || weekday === 6 ? INK.weekend : INK.text;
    context.font = "700 19px 'ZCOOL KuaiLe', 'PingFang SC', 'Microsoft YaHei', sans-serif";
    context.fillText(WEEKDAYS[weekday], x + columnWidth / 2, 16);
    context.font = "600 12px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    context.fillText(String(Number(date.slice(8, 10))), x + columnWidth / 2, 34);
    PLANNER_SLOTS.forEach((slot, slotIndex) => {
      const bars = art.bars(date, slot);
      const top = HEADER_H + slotIndex * rowHeight + 10;
      bars.slice(0, BARS_PER_CELL).forEach((bar, barIndex) => {
        const y = top + barIndex * 24;
        const width = barIndex === BARS_PER_CELL - 1 && bars.length > BARS_PER_CELL ? columnWidth - 34 : columnWidth - 14;
        context.globalAlpha = bar.done ? 0.4 : 1;
        context.fillStyle = BAR_COLORS[bar.color];
        context.beginPath();
        context.roundRect(x + 7, y, width, 17, 6);
        context.fill();
        context.globalAlpha = 1;
        if (bar.done) {
          context.strokeStyle = INK.faded;
          context.lineWidth = 2;
          context.beginPath();
          context.moveTo(x + 10, y + 8.5);
          context.lineTo(x + 7 + width - 3, y + 8.5);
          context.stroke();
        }
      });
      if (bars.length > BARS_PER_CELL) {
        context.fillStyle = INK.text;
        context.font = "700 13px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        context.fillText(`+${bars.length - BARS_PER_CELL + 1}`, x + columnWidth - 15, top + (BARS_PER_CELL - 1) * 24 + 9);
      }
    });
  });
  context.strokeStyle = INK.line;
  context.lineWidth = 2;
  for (let index = 1; index < 7; index += 1) {
    context.beginPath();
    context.moveTo(index * columnWidth, 4);
    context.lineTo(index * columnWidth, CANVAS_H - 4);
    context.stroke();
  }
  for (let index = 0; index < PLANNER_SLOTS.length; index += 1) {
    context.beginPath();
    context.moveTo(4, HEADER_H + index * rowHeight);
    context.lineTo(CANVAS_W - 4, HEADER_H + index * rowHeight);
    context.stroke();
  }
  if (art.empty) {
    context.fillStyle = "rgba(255, 236, 214, .82)";
    context.fillRect(40, CANVAS_H / 2 - 34, CANVAS_W - 80, 68);
    context.fillStyle = INK.text;
    context.font = "700 22px 'ZCOOL KuaiLe', 'PingFang SC', 'Microsoft YaHei', sans-serif";
    context.fillText(art.empty, CANVAS_W / 2, CANVAS_H / 2);
  }
}

function PageCanvas({ art, today, signature, label }: { art: PageArt; today: string; signature: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current?.getContext("2d");
    if (context) drawPage(context, art, today);
  }, [signature, today]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className="study-board-page" width={CANVAS_W} height={CANVAS_H} role="img" aria-label={label} />;
}

type Props = {
  planner: PlannerState;
  partnerPlan: SharedPlan | null;
  partnerLabel: string;
  today: string;
  now: number;
  page: BoardPage;
  onPage: (page: BoardPage) => void;
  onOpen: (page: BoardPage, rect: DOMRect) => void;
};

export default function StudyPlannerBoard({ planner, partnerPlan, partnerLabel, today, now, page, onPage, onOpen }: Props) {
  const paperRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  // 拖动的距离，按一页纸的宽度算（-1..1）
  const [dragX, setDragX] = useState(0);

  const myDates = today ? weekDates(today, planner.weekStartsOn) : [];
  const myItems = myDates.length ? visiblePlannerItems(planner, myDates, now) : [];
  const mine: PageArt = {
    dates: myDates,
    bars: (date, slot) => myItems.filter((item) => item.date === date && item.slot === slot).map((item) => ({ color: item.color, done: false })),
    empty: myItems.length ? null : "这周还空着，点开写计划",
  };
  const partnerDates = partnerPlan ? sharedWeekDates(partnerPlan, 0) : myDates;
  const partner: PageArt = {
    dates: partnerDates,
    bars: (date, slot) => sharedItemsAt(partnerPlan, date, slot).map((item) => ({ color: item.color, done: item.done })),
    empty: !partnerPlan ? "TA 还没分享计划" : partnerPlan.items.some((item) => partnerDates.includes(item.date)) ? null : "TA 这周还空着",
  };
  const mySignature = myItems.map((item) => `${item.key}:${item.date}:${item.slot}:${item.color}`).join(",") + `|${myDates.join(",")}`;
  const partnerSignature = partnerPlan ? `${partnerPlan.sentAt}|${partnerDates.join(",")}` : "none";

  const index = page === "mine" ? 0 : 1;

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    drag.current = { x: event.clientX, id: event.pointerId, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    if (Math.abs(dx) > 5) drag.current.moved = true;
    // 第一页再往右、最后一页再往左拖时有阻力
    const atEdge = (index === 0 && dx > 0) || (index === 1 && dx < 0);
    const width = event.currentTarget.querySelector(".study-board-paper")?.clientWidth || 1;
    setDragX((atEdge ? dx * 0.25 : dx) / width);
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    drag.current = null;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    setDragX(0);
    if (current.moved) {
      if (dx < -SWIPE_PX && page === "mine") onPage("partner");
      else if (dx > SWIPE_PX && page === "partner") onPage("mine");
      return;
    }
    const rect = paperRef.current?.getBoundingClientRect();
    if (rect) onOpen(page, rect);
  };

  return <>
    <div
      className="study-board"
      style={place(PLANNER_BOARD)}
      role="button"
      tabIndex={0}
      aria-label={`墙上的计划板：现在是${page === "mine" ? "我的计划" : `${partnerLabel}的计划`}。左右滑动翻页，点一下打开`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { drag.current = null; setDragX(0); }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") onPage("mine");
        else if (event.key === "ArrowRight") onPage("partner");
        else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          const rect = paperRef.current?.getBoundingClientRect();
          if (rect) onOpen(page, rect);
        }
      }}
    >
      <div ref={paperRef} className="study-board-paper" style={{
        left: `${((PLANNER_PAPER.x - PLANNER_BOARD.x) / PLANNER_BOARD.w) * 100}%`,
        top: `${((PLANNER_PAPER.y - PLANNER_BOARD.y) / PLANNER_BOARD.h) * 100}%`,
        width: `${(PLANNER_PAPER.w / PLANNER_BOARD.w) * 100}%`,
        height: `${(PLANNER_PAPER.h / PLANNER_BOARD.h) * 100}%`,
      }}>
        <div className={`study-board-track ${dragX ? "is-dragging" : ""}`} style={{ transform: `translateX(${(-index + dragX) * 50}%)` }}>
          <PageCanvas art={mine} today={today} signature={mySignature} label="我的本周计划" />
          <PageCanvas art={partner} today={today} signature={partnerSignature} label={`${partnerLabel}的本周计划`} />
        </div>
      </div>
    </div>
    <div className="study-board-tabs" style={point(PLANNER_TABS.x, PLANNER_TABS.y)} role="tablist" aria-label="计划板翻页">
      <button type="button" role="tab" aria-selected={page === "mine"} className={page === "mine" ? "active" : ""} onClick={() => onPage("mine")}>我的</button>
      <span className="study-board-dots" aria-hidden="true"><i className={page === "mine" ? "on" : ""} /><i className={page === "partner" ? "on" : ""} /></span>
      <button type="button" role="tab" aria-selected={page === "partner"} className={page === "partner" ? "active" : ""} onClick={() => onPage("partner")}>{partnerLabel}的</button>
    </div>
  </>;
}
