"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { createOrchard, spots } from "./orchard";
import { formatPomodoroTime, POMODORO_REWARD, type OrchardAction, type PomodoroState } from "./pomodoro";
import { createVisitor } from "./orchard-visitor";
import { scheduleCat, type CatAction } from "./pomodoro";
import PixelIcon from "./PixelIcon";

const stages = ["花苞", "开花", "青果", "膨大", "转色", "成熟"];
const icons = ["bud", "bloom", "green", "grow", "gold", "orange"];

type Props = {
  state: PomodoroState;
  petId: string;
  walkSheet: string;
  onCat: (action: CatAction) => void;
  remaining: number;
  progress: number;
  berries: number;
  onHarvest: (action: OrchardAction) => void;
  onMini: () => void;
  children: ReactNode;
  memory: ReactNode;
};

export default function OrangeClock({
  state,
  petId,
  walkSheet,
  onCat,
  remaining,
  progress,
  berries,
  onHarvest,
  onMini,
  children,
  memory,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef<HTMLCanvasElement>(null);
  const pick = useRef<HTMLButtonElement>(null);
  const orchard = useRef<ReturnType<typeof createOrchard> | null>(null);
  const catLayer = useRef<HTMLCanvasElement>(null);
  const catButton = useRef<HTMLButtonElement>(null);
  const visitor = useRef<ReturnType<typeof createVisitor> | null>(null);
  const sendCat = useEffectEvent(onCat);
  const previous = useRef(state);
  const [falling, setFalling] = useState(false);
  const [details, setDetails] = useState(false);
  const [receipt, setReceipt] = useState("");
  const resting = state.phase === "break";
  const growth = resting ? 0 : progress;
  const ripe = state.ripe > 0;
  const stage =
    ripe || falling ? 5 : !growth ? -1 : [0.08, 0.275, 0.425, 0.644, 1.01].findIndex((limit) => growth < limit);
  const display = formatPomodoroTime(remaining);

  useEffect(() => {
    const scene = createOrchard(canvas.current!);
    orchard.current = scene;
    const actor = createVisitor(catLayer.current!, scene, catButton.current!, petId, walkSheet, sendCat);
    visitor.current = actor;

    return () => {
      actor.clear();
      visitor.current = null;
      orchard.current = null;
    };
  }, [petId, walkSheet]);

  useEffect(() => {
    if (resting && state.status === "running" && state.catAt === undefined) {
      sendCat({ type: "schedule", at: scheduleCat(Math.random(), Math.random()) });
    }
  }, [resting, state.status, state.catAt]);

  useEffect(() => {
    orchard.current?.digits(clock.current, display);
  }, [display]);

  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before.phase === "break" && before.ripe && state.phase === "focus") {
      orchard.current?.act("pick", before, performance.now() / 1000);
      requestAnimationFrame(() => {
        setReceipt("");
        setFalling(true);
      });
    }
  }, [state]);

  useEffect(() => {
    canvas
      .current!.closest(".orchard")!
      .querySelectorAll("canvas[data-art]")
      .forEach((c) => orchard.current?.icon(c, c.getAttribute("data-art")));
    let frame = 0,
      last = -1;
    function draw(ms: number) {
      const tick = Math.floor((ms * (falling ? 48 : 24)) / 1000);
      if (tick !== last && orchard.current && visitor.current) {
        last = tick;
        visitor.current.advance(ms, state, spots, falling);
        const tip = orchard.current.frame(ms / 1000, state, growth, pick.current?.matches(":hover"), visitor.current);
        visitor.current.draw();
        if (pick.current) {
          pick.current.style.left = (tip.x / 232) * 100 + "%";
          pick.current.style.top = (tip.y / 206) * 100 + "%";
        }
      }
      frame = requestAnimationFrame(draw);
    }
    if (!details) frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [state, growth, falling, details]);

  useEffect(() => {
    if (!falling && !receipt) return;
    const id = window.setTimeout(
      () => {
        setFalling(false);
        setReceipt("");
      },
      falling ? 1830 : 1000,
    );
    return () => window.clearTimeout(id);
  }, [falling, receipt]);

  function act(action: OrchardAction) {
    if (falling) return;
    orchard.current?.act(action, state, performance.now() / 1000);
    if (action === "pick") {
      setReceipt("");
      setFalling(true);
    } else setReceipt("已收集 +" + (action === "basket" ? state.basket : 1));
    onHarvest(action);
  }

  return (
    <div className={`orchard phase-${state.phase}`}>
      <header>
        <h1>
          <canvas data-art="orange" />
          橙子钟
        </h1>
        <b>
          <PixelIcon name="strawberry" size={28} />
          {berries}
        </b>
        <button className="pomodoro-mini-launch" onClick={onMini}>
          ↗ 小窗模式
        </button>
        <button className="pomodoro-mini-launch" onClick={() => setDetails(!details)}>
          {details ? "返回橙子钟" : "记录与榨汁"}
        </button>
      </header>
      <div hidden={!details}>{memory}</div>
      <div hidden={details}>
        <div className="orchard-body">
          <div className="orchard-tree">
            <canvas ref={canvas} width={232} height={206} aria-label="橙树与藤筐" />
            {ripe && !falling && (
              <button
                className="orchard-pick"
                ref={pick}
                aria-label="摘下橙子"
                title="摘下橙子"
                onClick={() => act("pick")}
              />
            )}
            {!!state.basket && !falling && (
              <button
                className="orchard-bin"
                title="收集筐内橙子"
                aria-label="收集筐内橙子"
                onClick={() => act("basket")}
              />
            )}
            {spots.map(
              ([x, y], i) =>
                !!state.ground[i] &&
                !falling && (
                  <button
                    key={i}
                    className="orchard-loot"
                    style={{ left: (x / 232) * 100 + "%", top: (y / 206) * 100 + "%" }}
                    aria-label="捡起橙子"
                    onClick={() => act(i)}
                  >
                    {state.ground[i] > 1 && <span>×{state.ground[i]}</span>}
                  </button>
                ),
            )}
            {state.drops.map((x, i) => (
              <button key={i} className="orchard-loot"
                style={{ left: (x / 232) * 100 + "%", top: (185 / 206) * 100 + "%" }}
                aria-label="捡回小猫掉落的橙子"
                onClick={() => onCat({ type: "collectDrop", x })} />
            ))}
            <canvas ref={catLayer} width={696} height={618} className="orchard-cat-layer" aria-hidden="true" />
            <button ref={catButton} hidden className="orchard-cat" aria-label="赶跑偷橙子的小猫"
              onClick={() => visitor.current?.fright()} />
            {receipt && <output>{receipt}</output>}
          </div>
          <section className="orchard-clock">
            <strong>
              {resting
                ? "休息时间"
                : state.status === "idle"
                  ? "准备专注"
                  : state.status === "paused"
                    ? "已暂停"
                    : "专注时间"}
            </strong>
            <canvas ref={clock} role="timer" width={162} height={35} aria-label={display} />
            <div
              className="orange-desk-bar"
              role="progressbar"
              aria-label="计时进度"
              aria-valuenow={Math.round(progress * 100)}
            >
              <i style={{ width: progress * 100 + "%" }} />
            </div>
            <div className="orchard-reward">
              每轮收获 <PixelIcon name="strawberry" size={22} /> +{POMODORO_REWARD + state.juiceBonus}{" "}
              <canvas data-art="orange" /> +1
            </div>
            {children}
          </section>
        </div>
        <footer>
          <div className="orchard-stages">
            {stages.map((s, i) => (
              <span key={s} className={i === stage ? "current" : ""}>
                <canvas data-art={icons[i]} />
                {s}
              </span>
            ))}
          </div>
          <div className="orchard-totals">
            <canvas data-art="basket" />
            筐里 <b>{state.basket}/4</b>
            <canvas data-art="orange" />
            已收集 <b>{state.oranges}</b>
          </div>
        </footer>
      </div>
    </div>
  );
}
