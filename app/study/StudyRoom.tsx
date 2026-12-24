"use client";

// OH 自习室：一个房间、两张书桌。和放映厅一样配对一次、身份固定（生成码的那台电脑是右边戴耳机的小熊，加入的那台是左边戴蝴蝶结的小兔，两台电脑上一样），
// 谁进了自习室，谁的玩偶就出现在自己的书桌前；聊天冒气泡、记进纸条本。不放视频。
// 墙上的计划板左右滑动看我的 / TA 的计划（两边自动互相分享），唱片机打开黑胶唱片，窗外下着雪。
// 画面在游戏主窗口里；Windows 版由主进程负责同步（electron/study.cjs），网页版只能一个人自习。

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { formatPomodoroTime, getPomodoroRemaining, type PomodoroState } from "../game/pomodoro";
import type { PlannerState } from "../game/planner/planner";
import {
  buildSharedPlan, CHAT_MAX_LENGTH, chatLockedByFocus, createMusicClock, encodeMusicPing, encodeMusicPong, encodeMusicSignal, encodePoke, encodePomodoroSignal, shouldAdoptMusic, type MusicSignal, pomodoroSignal, shouldAdoptPomodoro, type PomodoroSignal, type PomodoroSignalType, cleanChatText, createPlanAssembler, decodeSharedPlan, encodeSharedPlan, formatRoomCode, generateRoomCode,
  normalizeRoomCode, parseStudyMessage, planMessages, taskEvents, encodeTaskEvent, describeTaskEvent, type SharedPlan, type StudyConfig,
} from "./protocol";
import StudyPlannerBoard, { type BoardPage } from "./StudyPlannerBoard";
import PartnerPlanSheet from "./PartnerPlanSheet";
import { BUBBLE, EMPTY_SEAT, GLASS_MASK, DOLL_NAME, ORANGE_CLOCK, otherSide, place, point, RECORD_PLAYER, seatOf, SPRITES, STAGE_H, STAGE_W, TURNTABLE, UI, WINDOW, type Side } from "./stageLayout";
import { shanghaiMinutes, SKY_IMAGES, skyAt, skySrc } from "./windowSky";
import { playStudySound, preloadStudySounds } from "./sounds";
import "./study.css";

export type StudyStatus = { role: string; inRoom: boolean; members: number; line?: string; messages: { msg: string }[] };
export type StudyBridge = {
  init: () => Promise<{ config: StudyConfig | null } | null>;
  setConfig: (config: StudyConfig | null) => Promise<boolean>;
  send: (text: string) => Promise<boolean>;
  /** "book"：水晶球里的日记本，单独一间房，不会让 TA 以为你在自习室 */
  enter: (room?: "book") => void;
  leave: () => void;
  onState: (callback: (status: StudyStatus) => void) => () => void;
};

type Props = {
  planner: PlannerState;
  today: string;
  now: number;
  musicPlaying: boolean;
  bridge?: StudyBridge;
  onClose: () => void;
  onOpenPlanner: (rect: DOMRect) => void;
  onOpenMusic: () => void;
  onOpenPomodoro: () => void;
  /** 我的橙子钟（和小屋里是同一个） */
  pomodoro: PomodoroState;
  /** 小屋那边我点了橙子钟的按钮后，用这里登记的函数把新的状态发给 TA（TA 在自习室里时才登记，走了就撤掉） */
  registerPomodoroLink: (send: PomodoroLink | null) => void;
  /** 收到 TA 的橙子钟：照着改我的 */
  onPomodoroSignal: (signal: PomodoroSignal) => void;
  /** 一起听：小屋那边我点了播放 / 暂停 / 换歌，用这里登记的函数发给 TA */
  registerMusicLink: (send: MusicLink | null) => void;
  /** 我这边唱片机现在在放什么 */
  getMusicNow: () => MusicNow;
  /** 收到 TA 的唱片：照着放，返回要提示的话。timing 说明这条进度是哪一刻的（performance.now() 的时间） */
  onMusicSignal: (signal: MusicSignal, timing: MusicTiming) => Promise<string>;
  /** 对表结果：TA 此刻放到 positionMs（at 时刻），我这边确认偏差后校准；返回我和 TA 还差多少毫秒（没在跟着放就是 null） */
  onMusicClock?: (sample: { trackId: number; positionMs: number; at: number; rtt: number }) => number | null;
  /** TA 在不在一起专注（橙子钟窗口上显示） */
  onTogetherChange?: (together: boolean) => void;
};

export type PomodoroLink = (type: PomodoroSignalType, state: PomodoroState) => void;
/** 我这边唱片机现在的样子（TA 进门时发过去对齐） */
export type MusicNow = { playing: boolean; buffering?: boolean; trackId: number | null; positionMs: number; following?: boolean };
/** 一条唱片信号里的进度是 positionAt 这一刻（performance.now()）的进度 */
export type MusicTiming = { positionAt: number };
export type MusicLink = (signal: Omit<MusicSignal, "lead">) => void;

type Bubble = { id: number; side: Side; text: string; at: number };
type LogEntry = { at: number; who: "me" | "partner"; text: string };

const BUBBLE_MS = 7000;
const TALK_MS = 2600;
const ARRIVE_MS = 1400;
const PAT_MS = 900;
const PAT_COOLDOWN_MS = 1200;
const CHIME_GAP_MS = 2000;
const PLAN_DEBOUNCE_MS = 500;
const PLAN_REFRESH_MS = 3 * 60_000;
const LOG_KEY = "oh-study-chat";
const PARTNER_PLAN_KEY = "oh-study-partner-plan";
const LOG_LIMIT = 300;
const PARTNER = "TA";
const POMODORO_NOTICES: Record<PomodoroSignalType, (signal: PomodoroSignal) => string> = {
  start: (signal) => signal.phase === "focus" ? `${PARTNER} 开始专注啦，一起加油（专注时不能递纸条）` : `${PARTNER} 开始休息啦，可以说说话`,
  pause: () => `${PARTNER} 暂停了橙子钟，可以递纸条了`,
  reset: () => `${PARTNER} 重置了橙子钟`,
  skip: () => `${PARTNER} 跳过了休息，准备下一轮专注`,
  state: (signal) => signal.status === "running" ? `已和 ${PARTNER} 的橙子钟对齐：${signal.phase === "focus" ? "一起专注中" : "一起休息中"}` : `已和 ${PARTNER} 的橙子钟对齐`,
};
const EMPTY_STATUS: StudyStatus = { role: "loading", inRoom: false, members: 0, messages: [] };

let bubbleSeq = 0;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* 存不下就只留在这次 */ }
}

/** 左右最多裁掉多少（参考图像素）：画面是 16:9，16:10 的屏幕铺满会把左边的计划板、右边的唱片机切掉。 */
const MAX_SIDE_CROP = 30;

/** 舞台按“铺满”等比缩放，但左右最多裁 MAX_SIDE_CROP；上下空出来的一点用墙色和地板色补上（见 .study-room 的背景）。--u 是参考图里 1 像素对应的屏幕像素。 */
function useStageBox(rootRef: React.RefObject<HTMLElement | null>) {
  const [box, setBox] = useState({ left: 0, top: 0, width: 0, height: 0 });
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const update = () => {
      const { width: availableWidth, height: availableHeight } = root.getBoundingClientRect();
      const scale = Math.min(Math.max(availableWidth / STAGE_W, availableHeight / STAGE_H), availableWidth / (STAGE_W - 2 * MAX_SIDE_CROP));
      const width = STAGE_W * scale;
      const height = STAGE_H * scale;
      setBox({ left: (availableWidth - width) / 2, top: (availableHeight - height) / 2, width, height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    return () => observer.disconnect();
  }, [rootRef]);
  return box;
}

/** 窗外：和小屋同一片雪林，天色每分钟跟着北京时间慢慢变（夜里再压暗一层）。玻璃遮罩把窗框、窗帘、橙子钟挡在前面。 */
function WindowView({ minutes }: { minutes: number }) {
  const sky = skyAt(minutes);
  return <div className="study-sky" style={place(WINDOW)} aria-hidden="true">
    {SKY_IMAGES.map((image) => {
      const opacity = image === sky.from ? 1 : image === sky.to ? sky.mix : 0;
      return <img key={image} src={skySrc(image)} alt="" draggable={false} style={{ opacity, zIndex: image === sky.from ? 1 : image === sky.to ? 2 : 0 }} />;
    })}
    <i style={{ opacity: sky.dark }} />
  </div>;
}

/** 窗外下雪：只画在窗户那一块，再用玻璃遮罩把窗框、橙子钟挡在前面。 */
function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seed = 11;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    // 远处的小雪片慢、近处的大雪片快
    const flakes = Array.from({ length: 150 }, () => {
      const depth = random();
      return { x: random(), y: random(), r: 0.9 + depth * 2.4, speed: 0.018 + depth * 0.05, sway: random() * Math.PI * 2, alpha: 0.45 + depth * 0.5 };
    });
    let frame = 0;
    let last = performance.now();
    const draw = (time: number) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      const delta = Math.min(0.05, (time - last) / 1000);
      last = time;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const unit = width / WINDOW.w;
      for (const flake of flakes) {
        if (!reduced) {
          flake.y += flake.speed * delta;
          flake.sway += delta * (0.6 + flake.speed * 8);
          if (flake.y > 1.03) { flake.y = -0.03; flake.x = random(); }
        }
        const x = (flake.x + Math.sin(flake.sway) * 0.012) * width;
        context.globalAlpha = flake.alpha;
        context.fillStyle = "#f4f2ff";
        context.beginPath();
        context.arc(x, flake.y * height, flake.r * unit, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} className="study-snow" style={place(WINDOW)} aria-hidden="true" />;
}

function PairingCard({ onCreate, onJoin, onLeave }: { onCreate: () => void; onJoin: (code: string) => void; onLeave: () => void }) {
  const [input, setInput] = useState("");
  const code = normalizeRoomCode(input);
  return (
    <div className="study-pairing-layer" role="dialog" aria-modal="true" aria-labelledby="study-pairing-title">
      <section className="study-pairing-card">
        <p className="study-pairing-eyebrow">OH STUDY · 两人自习室</p>
        <h1 id="study-pairing-title">第一次来，先和 TA 配成同桌</h1>
        <div className="study-pairing-options">
          <div className="study-pairing-option">
            <h2>我来开自习室</h2>
            <p>生成一个 6 位自习室码，发给 TA。这台电脑以后一直是右边戴蓝色耳机的小熊，TA 是左边的粉色小兔。</p>
            <button type="button" className="study-pairing-primary" onClick={onCreate}>创建自习室</button>
          </div>
          <form className="study-pairing-option" onSubmit={(event) => { event.preventDefault(); if (code) onJoin(code); }}>
            <h2>TA 已经开好了</h2>
            <p>输入 TA 发来的自习室码。这台电脑以后一直是左边戴粉色蝴蝶结的小兔，TA 是右边的蓝色小熊。</p>
            <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="例如 K7Q 2MX" maxLength={9} aria-label="自习室码" autoComplete="off" spellCheck={false} />
            <button type="submit" className="study-pairing-secondary" disabled={!code}>加入自习室</button>
          </form>
        </div>
        <p className="study-pairing-note">已经在放映厅配过对的话会自动沿用同一个码。配对一次就好，以后进门自动入座。</p>
        <button type="button" className="study-pairing-leave" onClick={onLeave}>先不配对，离开自习室</button>
      </section>
    </div>
  );
}

function ChatLog({ log, onClose }: { log: LogEntry[]; onClose: () => void }) {
  // 打开时翻到最新一页：只滚纸条本自己的列表。scrollIntoView 会连带把整个自习室往下滚，房间就“不见了”
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => { const list = listRef.current; if (list) list.scrollTop = list.scrollHeight; }, []);
  const dayOf = (at: number) => new Date(at).toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" });
  return (
    <div className="study-sheet-layer" role="dialog" aria-modal="true" aria-label="纸条本" onPointerDown={onClose}>
      <section className="study-log" onPointerDown={(event) => event.stopPropagation()}>
        <header><h2>纸条本</h2><p>在自习室里说过的话都记在这台电脑上</p><button type="button" className="study-sheet-close" onClick={onClose} aria-label="关闭">×</button></header>
        {log.length ? (
          <ol ref={listRef}>
            {log.map((entry, index) => {
              const date = new Date(entry.at);
              const day = dayOf(entry.at);
              const showDay = index === 0 || dayOf(log[index - 1].at) !== day;
              return [
                showDay && <li key={`day-${index}`} className="study-log-day">{day}</li>,
                <li key={index} className={`study-log-line ${entry.who}`}>
                  <time>{date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</time>
                  <b>{entry.who === "me" ? "我" : PARTNER}</b>
                  <span>{entry.text}</span>
                </li>,
              ];
            })}
          </ol>
        ) : <p className="study-sheet-empty">还没有纸条。在下面的输入框里和 TA 说句话吧。</p>}
      </section>
    </div>
  );
}

export default function StudyRoom({ planner, today, now, musicPlaying, bridge, onClose, onOpenPlanner, onOpenMusic, onOpenPomodoro, pomodoro, registerPomodoroLink, onPomodoroSignal, registerMusicLink, getMusicNow, onMusicSignal, onMusicClock, onTogetherChange }: Props) {
  // 窗外天色：每分钟按北京时间更新一次
  const [skyMinutes, setSkyMinutes] = useState(() => shanghaiMinutes());
  useEffect(() => {
    const timer = window.setInterval(() => setSkyMinutes(shanghaiMinutes()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const daylight = skyAt(skyMinutes).light;
  const rootRef = useRef<HTMLElement>(null);
  const box = useStageBox(rootRef);
  const [ready, setReady] = useState(!bridge);
  const [config, setConfig] = useState<StudyConfig | null>(null);
  const [status, setStatus] = useState<StudyStatus>(EMPTY_STATUS);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  // 自习室只在点了书柜之后才渲染（只在浏览器里），可以直接读本机存的纸条本和 TA 上次分享的计划
  const [log, setLog] = useState<LogEntry[]>(() => readJson<LogEntry[]>(LOG_KEY, []).filter((entry) => entry && typeof entry.text === "string").slice(-LOG_LIMIT));
  const [partnerPlan, setPartnerPlan] = useState<SharedPlan | null>(() => {
    const saved = readJson<string | null>(PARTNER_PLAN_KEY, null);
    return saved ? decodeSharedPlan(saved) : null;
  });
  const [boardPage, setBoardPage] = useState<BoardPage>("mine");
  const [showPartnerPlan, setShowPartnerPlan] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [draft, setDraft] = useState("");
  const [tick, setTick] = useState(() => Date.now());
  const [enteredAt] = useState(() => Date.now());
  const [partnerArrivedAt, setPartnerArrivedAt] = useState(0);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const partnerWasOnline = useRef(false);
  // 拍一拍：哪一边的玩偶刚被拍了（抖一下），以及我上次拍的时间（防止连点刷屏）
  const [pattedAt, setPattedAt] = useState<Record<Side, number>>({ left: 0, right: 0 });
  const lastPatSent = useRef(0);
  const lastChime = useRef(0);
  useEffect(() => { preloadStudySounds(); }, []);
  const chime = useCallback(() => {
    const at = Date.now();
    if (at - lastChime.current < CHIME_GAP_MS) return;
    lastChime.current = at;
    playStudySound("door");
  }, []);
  const partnerSideRef = useRef<Side>("left");
  const assemble = useRef(createPlanAssembler());
  const pomodoroRef = useRef(pomodoro);
  useEffect(() => { pomodoroRef.current = pomodoro; }, [pomodoro]);
  const onPomodoroSignalRef = useRef(onPomodoroSignal);
  useEffect(() => { onPomodoroSignalRef.current = onPomodoroSignal; }, [onPomodoroSignal]);
  const musicRef = useRef({ getMusicNow, onMusicSignal, onMusicClock });
  useEffect(() => { musicRef.current = { getMusicNow, onMusicSignal, onMusicClock }; }, [getMusicNow, onMusicSignal, onMusicClock]);
  const musicClock = useRef(createMusicClock());
  /** 最近一次对表时我和 TA 差多少毫秒、对过几次：差得少了就问得没那么勤 */
  const musicDrift = useRef({ trackId: -1, samples: 0, drift: Infinity });

  const desktop = Boolean(bridge);
  const partnerOnline = Boolean(config && status.inRoom && status.members >= 2);
  const mySide = seatOf(config?.role);
  const partnerSide = otherSide(mySide);
  const seated: Record<Side, boolean> = { [mySide]: true, [partnerSide]: partnerOnline } as Record<Side, boolean>;

  useEffect(() => { partnerSideRef.current = partnerSide; }, [partnerSide]);

  // 进门：主进程开始同步；离开（关掉自习室）：同步停掉，TA 那边看到你的玩偶离开
  useEffect(() => {
    if (!bridge) return;
    bridge.enter();
    bridge.init().then((value) => {
      setConfig(value?.config ?? null);
      setReady(true);
    });
    return () => {
      bridge.leave();
      // 我离开自习室：也哼一声
      playStudySound("door");
    };
  }, [bridge]);

  const addBubble = useCallback((side: Side, text: string) => {
    const at = Date.now();
    setBubbles((current) => [...current.filter((bubble) => bubble.side !== side || at - bubble.at < BUBBLE_MS).slice(-4), { id: (bubbleSeq += 1), side, text, at }]);
  }, []);

  const addLog = useCallback((who: LogEntry["who"], text: string) => {
    setLog((current) => {
      const next = [...current, { at: Date.now(), who, text }].slice(-LOG_LIMIT);
      writeJson(LOG_KEY, next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!bridge) return;
    let active = true;
    let musicMessage = 0;
    const unsubscribe = bridge.onState((next) => {
      setStatus(next);
      const receivedAt = performance.now();
      for (const { msg } of next.messages) {
        const message = parseStudyMessage(msg);
        if (!message || message.kind === "control") continue;
        if (message.kind === "poke") {
          // TA 拍了拍我：我自己的玩偶抖一下，响一声
          const mine = otherSide(partnerSideRef.current);
          setPattedAt((current) => ({ ...current, [mine]: Date.now() }));
          playStudySound("pat");
          setNotice(`${PARTNER} 拍了拍你`);
          addLog("partner", "（拍了拍我）");
          continue;
        }
        if (message.kind === "task") {
          // TA 做完 / 删掉了任务：底部提示一下，纸条本里记一笔
          const said = describeTaskEvent(message.event);
          setNotice(`${PARTNER} ${said}`);
          addLog("partner", `（${said}）`);
          continue;
        }
        if (message.kind === "chat") {
          addBubble(partnerSideRef.current, message.text);
          addLog("partner", message.text);
          continue;
        }
        if (message.kind === "musicClock") {
          const { clock } = message;
          if (clock.type === "ping") {
            // TA 问我放到哪了：我是带头放的那一边就马上回
            const now = musicRef.current.getMusicNow();
            if (now.playing && !now.following && !now.buffering && now.trackId !== null) void bridge.send(encodeMusicPong(clock.id, now.trackId, now.positionMs));
          } else {
            const sample = musicClock.current.pong(clock.id, receivedAt);
            if (!sample?.trusted) continue;
            const drift = musicRef.current.onMusicClock?.({ trackId: clock.trackId, positionMs: clock.positionMs + sample.rtt / 2, at: receivedAt, rtt: sample.rtt }) ?? null;
            if (drift === null) continue;
            const seen = musicDrift.current;
            musicDrift.current = { trackId: clock.trackId, samples: seen.trackId === clock.trackId ? seen.samples + 1 : 1, drift: Math.abs(drift) };
          }
          continue;
        }
        if (message.kind === "music") {
          const timing = { positionAt: receivedAt - musicClock.current.oneWay() };
          if (message.signal.type === "cue") { void musicRef.current.onMusicSignal(message.signal, timing); continue; }
          if (!shouldAdoptMusic(message.signal, musicRef.current.getMusicNow().playing)) continue;
          const current = ++musicMessage;
          void musicRef.current.onMusicSignal(message.signal, timing).then((said) => {
            if (active && current === musicMessage && said) setNotice(said);
          });
          continue;
        }
        if (message.kind === "pomodoro") {
          const { signal } = message;
          if (!shouldAdoptPomodoro(signal, pomodoroRef.current)) continue;
          onPomodoroSignalRef.current(signal);
          const said = POMODORO_NOTICES[signal.type](signal);
          if (said) setNotice(said);
          continue;
        }
        const plan = assemble.current(message);
        if (plan) {
          setPartnerPlan(plan);
          writeJson(PARTNER_PLAN_KEY, encodeSharedPlan(plan));
        }
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [bridge, addBubble, addLog]);

  // 我的计划分享给 TA：TA 一进门发一次；我改了计划（停手半秒后）马上再发，正在发的时候又改了就发完再补一次；两人都在时每 3 分钟补发一次
  const myPlanSignature = useMemo(() => (today ? JSON.stringify(buildSharedPlan(planner, today, 0).items) : ""), [planner, today]);
  const latestPlan = useRef({ planner, today });
  useEffect(() => { latestPlan.current = { planner, today }; }, [planner, today]);
  const sendingPlan = useRef(false);
  const planDirty = useRef(false);
  const sendMyPlan = useCallback(async () => {
    if (!bridge || !latestPlan.current.today) return;
    if (sendingPlan.current) { planDirty.current = true; return; }
    sendingPlan.current = true;
    try {
      do {
        planDirty.current = false;
        const { planner: current, today: day } = latestPlan.current;
        for (const message of planMessages(buildSharedPlan(current, day, Date.now()))) {
          if (!await bridge.send(message)) break;
        }
      } while (planDirty.current);
    } finally {
      sendingPlan.current = false;
    }
  }, [bridge]);
  // 我做完（拖进完成文件夹）或删掉了任务：TA 在的话告诉 TA 一声，我的纸条本里也记一笔
  const lastTasks = useRef(planner.tasks);
  useEffect(() => {
    const before = lastTasks.current;
    lastTasks.current = planner.tasks;
    if (before === planner.tasks || !bridge || !partnerOnline) return;
    for (const event of taskEvents(before, planner.tasks)) {
      void bridge.send(encodeTaskEvent(event)).then((sent) => { if (sent) addLog("me", `（${describeTaskEvent(event)}）`); }).catch(() => undefined);
    }
  }, [planner.tasks, bridge, partnerOnline, addLog]);
  useEffect(() => {
    if (!partnerOnline || !myPlanSignature) return;
    const timer = window.setTimeout(sendMyPlan, partnerWasOnline.current ? PLAN_DEBOUNCE_MS : 800);
    return () => window.clearTimeout(timer);
  }, [partnerOnline, myPlanSignature, sendMyPlan]);
  useEffect(() => {
    if (!partnerOnline) return;
    const timer = window.setInterval(sendMyPlan, PLAN_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [partnerOnline, sendMyPlan]);

  // TA 进门 / 离开
  useEffect(() => {
    if (partnerOnline && !partnerWasOnline.current) {
      setPartnerArrivedAt(Date.now());
      chime();
      setNotice(`${PARTNER} 来自习啦，坐在你${partnerSideRef.current === "left" ? "左" : "右"}边`);
    }
    if (!partnerOnline && partnerWasOnline.current) {
      chime();
      setNotice(`${PARTNER} 先离开自习室了`);
    }
    partnerWasOnline.current = partnerOnline;
  }, [partnerOnline, chime]);
  // 我自己进门（连上自习室）时也“叮咚”一声
  useEffect(() => { if (status.inRoom) chime(); }, [status.inRoom, chime]);

  // 一起专注：TA 在自习室里时，我点橙子钟的按钮就把新状态发给 TA；TA 刚进门时把我正在走的橙子钟发过去
  const lead = config?.role === "master";
  useEffect(() => {
    if (!bridge || !partnerOnline) return;
    registerPomodoroLink((type, state) => { void bridge.send(encodePomodoroSignal(pomodoroSignal(type, state, Date.now(), lead))); });
    const mine = pomodoroRef.current;
    if (mine.status !== "idle") void bridge.send(encodePomodoroSignal(pomodoroSignal("state", mine, Date.now(), lead)));
    return () => registerPomodoroLink(null);
  }, [bridge, partnerOnline, lead, registerPomodoroLink]);
  // 一起听：同上，TA 刚进门时我正在放歌就把这首和进度发过去
  useEffect(() => {
    if (!bridge || !partnerOnline) return;
    registerMusicLink((signal) => { void bridge.send(encodeMusicSignal({ ...signal, lead })); });
    const now = musicRef.current.getMusicNow();
    if (now.playing && now.trackId !== null) void bridge.send(encodeMusicSignal({ type: "state", playing: true, trackId: now.trackId, positionMs: now.positionMs, lead }));
    return () => registerMusicLink(null);
  }, [bridge, partnerOnline, lead, registerMusicLink]);
  // 跟着 TA 放歌时隔一会儿对一次表：刚换歌、还没对准时每 1.5 秒一次，对准了就 4 秒一次
  useEffect(() => {
    if (!bridge || !partnerOnline) return;
    musicClock.current.reset();
    musicDrift.current = { trackId: -1, samples: 0, drift: Infinity };
    let lastPing = 0;
    const timer = window.setInterval(() => {
      const now = musicRef.current.getMusicNow();
      if (!now.playing || !now.following || now.trackId === null) return;
      const seen = musicDrift.current;
      const settled = seen.trackId === now.trackId && seen.samples >= 3 && seen.drift <= 150;
      const at = performance.now();
      if (at - lastPing < (settled ? 4000 : 1500)) return;
      lastPing = at;
      void bridge.send(encodeMusicPing(musicClock.current.ping(at)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [bridge, partnerOnline]);
  useEffect(() => {
    onTogetherChange?.(partnerOnline);
  }, [partnerOnline, onTogetherChange]);
  useEffect(() => () => onTogetherChange?.(false), [onTogetherChange]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const at = Date.now();
      setTick(at);
      setBubbles((current) => (current.some((bubble) => at - bubble.at >= BUBBLE_MS) ? current.filter((bubble) => at - bubble.at < BUBBLE_MS) : current));
    }, 250);
    return () => window.clearInterval(timer);
  }, []);

  const saveConfig = async (next: StudyConfig | null) => {
    if (bridge && await bridge.setConfig(next)) setConfig(next);
  };

  const sendChat = async (event: FormEvent) => {
    event.preventDefault();
    const text = cleanChatText(draft);
    if (!text) return;
    if (!bridge) { setNotice("和 TA 聊天需要 Windows 版"); return; }
    if (chatLockedByFocus(pomodoro)) { setNotice("专注中先不说话，休息或暂停橙子钟后再递纸条"); return; }
    setDraft("");
    if (await bridge.send(text)) {
      addBubble(mySide, text);
      addLog("me", text);
    } else {
      setDraft(text);
      setNotice("纸条没递出去，稍后再试");
    }
  };

  const patPartner = async () => {
    if (!bridge || !partnerOnline) return;
    if (chatLockedByFocus(pomodoro)) { setNotice("专注中先别拍 TA，休息或暂停橙子钟后再拍"); return; }
    const at = Date.now();
    if (at - lastPatSent.current < PAT_COOLDOWN_MS) return;
    lastPatSent.current = at;
    setPattedAt((current) => ({ ...current, [partnerSide]: at }));
    playStudySound("pat");
    if (await bridge.send(encodePoke(at))) {
      setNotice(`你拍了拍 ${PARTNER}`);
      addLog("me", "（拍了拍 TA）");
    } else {
      setNotice("没拍到 TA，稍后再试");
    }
  };

  const copyCode = async () => {
    if (!config) return;
    try {
      await navigator.clipboard.writeText(config.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setNotice(`自习室码：${formatRoomCode(config.code)}`);
    }
  };

  const openBoard = (page: BoardPage, rect: DOMRect) => {
    if (page === "mine") onOpenPlanner(rect);
    else setShowPartnerPlan(true);
  };

  const talking = (side: Side) => bubbles.some((bubble) => bubble.side === side && tick - bubble.at < TALK_MS);
  const myArriving = tick - enteredAt < ARRIVE_MS;
  const partnerArriving = partnerOnline && tick - partnerArrivedAt < ARRIVE_MS;
  const focusLocked = desktop && chatLockedByFocus(pomodoro);
  const pomodoroLeft = getPomodoroRemaining(pomodoro, tick);
  const seatStatus = !desktop ? "网页版只能一个人自习" : !config ? "" : !status.inRoom ? "正在进入自习室…" : partnerOnline ? `${PARTNER} 在自习` : `等 ${PARTNER} 入座…`;
  const stageStyle = {
    left: box.left, top: box.top, width: box.width, height: box.height,
    "--u": `${box.width / STAGE_W}px`,
    "--cut-x": `${Math.max(0, -box.left)}px`,
    "--cut-y": `${Math.max(0, -box.top)}px`,
    "--glass-mask": `url("${GLASS_MASK}")`,
  } as CSSProperties;

  const doll = (side: Side) => {
    const sprite = side === "left" ? SPRITES.dollLeft : SPRITES.dollRight;
    const arriving = side === mySide ? myArriving : partnerArriving;
    const patted = tick - pattedAt[side] < PAT_MS;
    const motion = patted ? "patted" : arriving ? "arriving" : talking(side) ? "talking" : "";
    return <img key={side} className={`study-doll study-doll-${side} ${seated[side] ? "is-seated" : ""} ${motion}`} src={sprite.src} alt="" draggable={false} style={place(sprite)} />;
  };
  const partnerSprite = partnerSide === "left" ? SPRITES.dollLeft : SPRITES.dollRight;

  return (
    <main ref={rootRef} className="study-room" data-partner={partnerOnline ? "online" : "offline"} aria-label="OH 自习室">
      <div className="study-stage" style={stageStyle}>
        <img className="study-room-art" src={SPRITES.room.src} alt="温馨的自习室：窗外下着雪，两张书桌和台灯、墙上的计划板、唱片机" draggable={false} />
        <WindowView minutes={skyMinutes} />
        <Snowfall />
        <div className="study-daylight" style={{ opacity: daylight }} aria-hidden="true" />
        {doll("left")}
        {doll("right")}
        {desktop && partnerOnline && <button type="button" className="study-doll-pat" style={place(partnerSprite)} onClick={() => void patPartner()} aria-label={`拍一拍 ${DOLL_NAME[partnerSide]}`} title="拍一拍"><span>拍一拍</span></button>}
        {(["left", "right"] as const).map((side) => (
          <div key={side} className={`study-bubbles study-bubbles-${side}`} style={point(BUBBLE[side].x, BUBBLE[side].y)}>
            {bubbles.filter((bubble) => bubble.side === side).slice(-2).map((bubble) => (
              <p key={bubble.id} className={`study-bubble ${tick - bubble.at > BUBBLE_MS - 900 ? "leaving" : ""}`}>{bubble.text}</p>
            ))}
          </div>
        ))}
        {partnerArriving && <div className="study-sparkles" style={point(EMPTY_SEAT[partnerSide].x, EMPTY_SEAT[partnerSide].y - 20)} aria-hidden="true"><i /><i /><i /><i /><i /></div>}
        {desktop && config && !partnerOnline && <p className="study-empty-seat" style={point(EMPTY_SEAT[partnerSide].x, EMPTY_SEAT[partnerSide].y)}>{PARTNER} 的座位</p>}

        <StudyPlannerBoard planner={planner} partnerPlan={partnerPlan} partnerLabel={PARTNER} today={today} now={now} page={boardPage} onPage={setBoardPage} onOpen={openBoard} />
        <button type="button" className="study-record" style={place(RECORD_PLAYER)} onClick={onOpenMusic} aria-label="打开黑胶唱片与网易云歌单"><span>黑胶唱片</span></button>
        <button type="button" className={`study-clock ${pomodoro.status !== "idle" ? `is-${pomodoro.status} phase-${pomodoro.phase}` : ""}`} style={place(ORANGE_CLOCK)} onClick={onOpenPomodoro} aria-label={`打开橙子专注钟${partnerOnline ? "，和 TA 一起专注" : ""}`}>
          <span>{pomodoro.status === "idle" ? (partnerOnline ? "一起专注" : "橙子钟") : `${pomodoro.status === "paused" ? "暂停 " : pomodoro.phase === "focus" ? "专注 " : "休息 "}${formatPomodoroTime(pomodoroLeft)}`}</span>
        </button>
        {musicPlaying && <div className="study-notes" style={point(TURNTABLE.x, TURNTABLE.y)} aria-hidden="true"><i>♪</i><i>♫</i><i>♪</i></div>}

        <div className="study-ticket" style={place(UI.ticket)}>
          <div className="study-ticket-main">
            <span className="study-ticket-label"><b>自习室</b><small>{status.line || "OH STUDY"}</small></span>
            {config
              ? <button type="button" className="study-ticket-code" onClick={copyCode} title="复制自习室码发给 TA">{copied ? "已复制" : formatRoomCode(config.code)}</button>
              : <span className="study-ticket-code">{desktop ? "未配对" : "一个人"}</span>}
            <span className={`study-ticket-status ${partnerOnline ? "online" : ""}`}><i /><span>{config ? `我是${DOLL_NAME[mySide]} · ` : ""}{seatStatus}</span></span>
          </div>
          {desktop && config && <button type="button" className="study-ticket-change" onClick={() => { if (window.confirm("更换自习室后需要和 TA 重新配对，确定吗？")) saveConfig(null); }}>更换</button>}
        </div>

        <nav className="study-controls" style={place(UI.controls)} aria-label="自习室">
          <button type="button" className="study-pomodoro" onClick={onOpenPomodoro}>橙子钟</button>
          <button type="button" onClick={() => setShowLog(true)}>纸条本</button>
          <button type="button" className="study-leave" onClick={onClose}>离开自习室</button>
        </nav>

        <form className={`study-chat ${focusLocked ? "is-locked" : ""}`} style={place(UI.chat)} onSubmit={sendChat}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={CHAT_MAX_LENGTH} placeholder={!desktop ? "和 TA 聊天需要 Windows 版" : focusLocked ? `专注中，先别说话～ 还剩 ${formatPomodoroTime(pomodoroLeft)}，休息或暂停后再递纸条` : partnerOnline ? "小声和 TA 说点什么…" : `${PARTNER} 还没来，先写好想说的话`} aria-label="聊天" disabled={!desktop || focusLocked} />
          <button type="submit" disabled={!cleanChatText(draft) || !status.inRoom || focusLocked}>{focusLocked ? "专注中" : "递纸条"}</button>
        </form>
      </div>

      {notice && <p className="study-notice" role="status">{notice}</p>}
      {showPartnerPlan && <PartnerPlanSheet plan={partnerPlan} label={PARTNER} today={today} online={partnerOnline} onClose={() => setShowPartnerPlan(false)} />}
      {showLog && <ChatLog log={log} onClose={() => setShowLog(false)} />}
      {desktop && ready && !config && (
        <PairingCard onCreate={() => saveConfig({ code: generateRoomCode(), role: "master" })} onJoin={(code) => saveConfig({ code, role: "member" })} onLeave={onClose} />
      )}
    </main>
  );
}
