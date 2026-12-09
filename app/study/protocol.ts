// 自习室的纯规则：房间名、聊天、互相分享计划板。主进程、自习室界面和测试共用。
// 自习室和放映厅一样走 VideoTogether 的聊天通道（见 electron/study.cjs），只是不放视频：
// 普通文字就是聊天；以 ⁣（看不见的分隔符）开头的是控制信号，界面不显示。
import { courseOccurrences, sortPlannerItems, taskItem, startOfWeek, addDays, getTeachingWeek, PLANNER_COLORS, PLANNER_SLOTS, type PlannerColor, type PlannerSlot, type PlannerState } from "../game/planner/planner.ts";
import { cleanChatText, normalizeRoomCode, type TheaterConfig } from "../theater/protocol.ts";
import { POMODORO_BREAK_MS, POMODORO_FOCUS_MS, type PomodoroPhase, type PomodoroState, type PomodoroStatus } from "../game/pomodoro.ts";

export { cleanChatText, CHAT_MAX_LENGTH, formatRoomCode, generateRoomCode, normalizeRoomCode } from "../theater/protocol.ts";

export type StudyConfig = TheaterConfig;

/** 自习室和放映厅用同一个 6 位码，但房间名不同，两边的在线状态和聊天互不串。 */
export function studyRoomCredentials(code: string) {
  return { name: `OH-STUDY-${code}`, password: `oh-${code.toLowerCase()}-study` };
}

export function isStudyConfig(value: unknown): value is StudyConfig {
  if (!value || typeof value !== "object") return false;
  const { code, role } = value as Record<string, unknown>;
  return typeof code === "string" && normalizeRoomCode(code) === code && (role === "master" || role === "member");
}

const CONTROL = "⁣";
/** 计划板分片：⁣OH:PLAN:<编号>:<第几片>:<共几片>:<内容> */
export const PLAN_PREFIX = `${CONTROL}OH:PLAN:`;
/** 一片最多多少字：VideoTogether 的聊天没有写明上限，切小一点稳妥。 */
export const PLAN_CHUNK = 700;
/** 分享几天：本周 + 下周 */
export const SHARED_DAYS = 14;
export const MAX_SHARED_ITEMS = 160;
const MAX_TITLE = 40;

/** 分享给 TA 的计划：只有显示需要的字段，不带备注、地点、番茄数。 */
export type SharedPlanItem = {
  date: string;
  slot: PlannerSlot;
  title: string;
  startTime: string | null;
  endTime: string | null;
  color: PlannerColor;
  course: boolean;
  done: boolean;
};

export type SharedPlan = {
  v: 1;
  sentAt: number;
  /** 分享范围的第一天（本周第一天） */
  start: string;
  weekStartsOn: 0 | 1;
  /** 这一周是第几教学周（没设学期开始就是 null） */
  week: number | null;
  items: SharedPlanItem[];
};

export type StudyMessage =
  | { kind: "chat"; text: string }
  | { kind: "plan"; id: string; index: number; count: number; data: string }
  | { kind: "pomodoro"; signal: PomodoroSignal }
  | { kind: "music"; signal: MusicSignal }
  | { kind: "poke" }
  | { kind: "control" };

/** 从自己的计划板生成要分享的计划：本周和下周的课程、待办（做完的也带上，打个勾）。 */
export function buildSharedPlan(planner: PlannerState, today: string, now: number): SharedPlan {
  const start = startOfWeek(today, planner.weekStartsOn);
  const dates = Array.from({ length: SHARED_DAYS }, (_, index) => addDays(start, index));
  const wanted = new Set(dates);
  // 课程：上完的课也显示（TA 想看的是一整周的安排）；待办：做完的也带上，标记 done
  const doneIds = new Set(planner.tasks.filter((task) => task.completedAt).map((task) => task.id));
  const tasks = planner.tasks.filter((task) => wanted.has(task.date)).map(taskItem);
  // 按日期排，同一天里按时间（sort 是稳定的）
  const items = sortPlannerItems([...courseOccurrences(planner, dates), ...tasks])
    .sort((left, right) => left.date.localeCompare(right.date))
    .slice(0, MAX_SHARED_ITEMS)
    .map((item) => ({
      date: item.date,
      slot: item.slot,
      title: item.title.slice(0, MAX_TITLE),
      startTime: item.startTime,
      endTime: item.endTime,
      color: item.color,
      course: item.kind === "course",
      done: item.kind === "task" && doneIds.has(item.id),
    }));
  return { v: 1, sentAt: now, start, weekStartsOn: planner.weekStartsOn, week: getTeachingWeek(today, planner.semesterStart), items };
}

// 压缩成数组，省一半字数：[日期, 时段, 标题, 开始, 结束, 颜色, 课程?1:0, 完成?1:0]
type PackedItem = [string, number, string, string, string, number, number, number];

export function encodeSharedPlan(plan: SharedPlan) {
  const items: PackedItem[] = plan.items.map((item) => [
    item.date, PLANNER_SLOTS.indexOf(item.slot), item.title, item.startTime ?? "", item.endTime ?? "",
    Math.max(0, PLANNER_COLORS.indexOf(item.color)), item.course ? 1 : 0, item.done ? 1 : 0,
  ]);
  return JSON.stringify([1, plan.sentAt, plan.start, plan.weekStartsOn, plan.week, items]);
}

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

/** 解析 TA 发来的计划。内容来自对方电脑，逐项校验，不合法的项直接丢掉。 */
export function decodeSharedPlan(raw: string): SharedPlan | null {
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(value) || value[0] !== 1 || value.length < 6) return null;
  const [, sentAt, start, weekStartsOn, week, items] = value as unknown[];
  if (typeof sentAt !== "number" || !Number.isFinite(sentAt) || typeof start !== "string" || !datePattern.test(start) || !Array.isArray(items)) return null;
  const plan: SharedPlan = {
    v: 1,
    sentAt,
    start,
    weekStartsOn: weekStartsOn === 0 ? 0 : 1,
    week: typeof week === "number" && Number.isInteger(week) && week > 0 && week < 100 ? week : null,
    items: [],
  };
  for (const entry of items.slice(0, MAX_SHARED_ITEMS)) {
    if (!Array.isArray(entry) || entry.length < 8) continue;
    const [date, slot, title, startTime, endTime, color, course, done] = entry as unknown[];
    if (typeof date !== "string" || !datePattern.test(date) || typeof title !== "string") continue;
    const cleanTitle = cleanChatText(title).slice(0, MAX_TITLE);
    if (!cleanTitle) continue;
    plan.items.push({
      date,
      slot: PLANNER_SLOTS[typeof slot === "number" ? slot : -1] ?? "morning",
      title: cleanTitle,
      startTime: typeof startTime === "string" && timePattern.test(startTime) ? startTime : null,
      endTime: typeof endTime === "string" && timePattern.test(endTime) ? endTime : null,
      color: PLANNER_COLORS[typeof color === "number" ? color : -1] ?? "berry",
      course: course === 1,
      done: done === 1,
    });
  }
  return plan;
}

/** 把一份计划切成几条聊天消息。 */
export function planMessages(plan: SharedPlan, id: string = plan.sentAt.toString(36)) {
  const data = encodeSharedPlan(plan);
  const count = Math.max(1, Math.ceil(data.length / PLAN_CHUNK));
  return Array.from({ length: count }, (_, index) => `${PLAN_PREFIX}${id}:${index}:${count}:${data.slice(index * PLAN_CHUNK, (index + 1) * PLAN_CHUNK)}`);
}

export function parseStudyMessage(raw: unknown): StudyMessage | null {
  if (typeof raw !== "string") return null;
  if (raw.startsWith(PLAN_PREFIX)) {
    const match = /^([0-9a-z]{1,16}):(\d{1,3}):(\d{1,3}):/.exec(raw.slice(PLAN_PREFIX.length));
    if (!match) return null;
    const index = Number(match[2]);
    const count = Number(match[3]);
    if (count < 1 || index >= count) return null;
    return { kind: "plan", id: match[1], index, count, data: raw.slice(PLAN_PREFIX.length + match[0].length) };
  }
  if (raw.startsWith(MUSIC_PREFIX)) {
    const signal = decodeMusicSignal(raw);
    return signal ? { kind: "music", signal } : null;
  }
  if (raw.startsWith(POMO_PREFIX)) {
    const signal = decodePomodoroSignal(raw);
    return signal ? { kind: "pomodoro", signal } : null;
  }
  if (raw.startsWith(POKE_PREFIX)) return { kind: "poke" };
  // 其他控制信号（放映厅的牵手、“我在”等）都不显示
  if (raw.startsWith(CONTROL)) return { kind: "control" };
  const text = cleanChatText(raw);
  return text ? { kind: "chat", text } : null;
}

/** 收 TA 的计划分片：同一编号凑齐了就拼起来解析；只保留最新的一份。 */
export function createPlanAssembler() {
  let current: { id: string; count: number; parts: (string | undefined)[] } | null = null;
  return (message: Extract<StudyMessage, { kind: "plan" }>): SharedPlan | null => {
    if (!current || current.id !== message.id || current.count !== message.count) {
      current = { id: message.id, count: message.count, parts: Array.from({ length: message.count }, () => undefined) };
    }
    current.parts[message.index] = message.data;
    if (current.parts.some((part) => part === undefined)) return null;
    const plan = decodeSharedPlan(current.parts.join(""));
    current = null;
    return plan;
  };
}

/** 某一天、某个时段的分享计划，排好序。 */
export function sharedItemsAt(plan: SharedPlan | null, date: string, slot: PlannerSlot) {
  return plan ? plan.items.filter((item) => item.date === date && item.slot === slot) : [];
}

/** 分享范围里某一周的 7 天（0 = 本周，1 = 下周）。 */
export function sharedWeekDates(plan: SharedPlan, weekIndex: number) {
  return Array.from({ length: 7 }, (_, index) => addDays(plan.start, weekIndex * 7 + index));
}

// ---- 一起专注：两个人的橙子钟同步 ----
// 谁在自习室里点了开始 / 暂停 / 重置 / 跳过休息，就把点完之后的橙子钟（阶段、状态、还剩多久）发给 TA，
// TA 那边直接照着设成一样的（“还剩多久”按收到的时刻重新算结束时间，两台电脑的时钟不准也没关系）。
// 专注结束转休息、休息结束这些是两边各自按时间走的，不用发；草莓奖励也是各自拿。
// TA 进门时，如果我的橙子钟正在走或暂停着，发一份“现状”；两边都在走时以创建房间的那一边为准。

/** 拍一拍：带一个随机尾巴，连拍两下也不会被当成同一条消息 */
export const POKE_PREFIX = `${CONTROL}OH:POKE:`;
export function encodePoke(now = Date.now()) {
  return `${POKE_PREFIX}${now.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

export const POMO_PREFIX = `${CONTROL}OH:POMO:`;
export type PomodoroSignalType = "start" | "pause" | "reset" | "skip" | "state";
export type PomodoroSignal = { type: PomodoroSignalType; phase: PomodoroPhase; status: PomodoroStatus; remainingMs: number; lead: boolean };
const SIGNAL_TYPES: PomodoroSignalType[] = ["start", "pause", "reset", "skip", "state"];

export function pomodoroSignal(type: PomodoroSignalType, state: PomodoroState, now: number, lead: boolean): PomodoroSignal {
  const remainingMs = state.status === "running" && state.endsAt !== null ? Math.max(0, state.endsAt - now) : state.remainingMs;
  return { type, phase: state.phase, status: state.status, remainingMs: Math.round(remainingMs), lead };
}

export function encodePomodoroSignal(signal: PomodoroSignal) {
  return `${POMO_PREFIX}${signal.type}:${signal.phase}:${signal.status}:${signal.remainingMs}:${signal.lead ? 1 : 0}`;
}

export function decodePomodoroSignal(raw: string): PomodoroSignal | null {
  const match = /^(start|pause|reset|skip|state):(focus|break):(idle|running|paused):(\d{1,8}):([01])$/.exec(raw.slice(POMO_PREFIX.length));
  if (!match) return null;
  const phase = match[2] as PomodoroPhase;
  const remainingMs = Math.min(Number(match[4]), phase === "focus" ? POMODORO_FOCUS_MS : POMODORO_BREAK_MS);
  return { type: match[1] as PomodoroSignalType, phase, status: match[3] as PomodoroStatus, remainingMs, lead: match[5] === "1" };
}

/** 收到 TA 的“现状”时要不要照着改：我这边没在用，或者 TA 是创建房间的一边。点按钮的信号总是照着改。 */
export function shouldAdoptPomodoro(signal: PomodoroSignal, mine: PomodoroState) {
  return SIGNAL_TYPES.includes(signal.type) && (signal.type !== "state" || mine.status === "idle" || signal.lead);
}

/** 把我的橙子钟设成和 TA 一样（只改计时，完成次数、草莓不动）。 */
export function adoptPomodoroSignal(state: PomodoroState, signal: PomodoroSignal, now: number): PomodoroState {
  const running = signal.status === "running";
  return { ...state, phase: signal.phase, status: signal.status, endsAt: running ? now + signal.remainingMs : null, remainingMs: signal.remainingMs };
}

/** 专注正在走的时候不能递纸条；休息、暂停、还没开始都可以。 */
export function chatLockedByFocus(state: PomodoroState) {
  return state.phase === "focus" && state.status === "running";
}

// ---- 一起听：黑胶唱片同步 ----
// 只交换歌曲编号和播放进度。两端各自在本机加载音频。
// 谁在自习室里点了播放 / 暂停 / 换歌（包括一首放完自动下一首），就发给 TA，TA 那边照着放；
// TA 进门时，如果我正在放歌，发一份“现状”；两边都在放，以创建房间的一边为准。

export const MUSIC_PREFIX = `${CONTROL}OH:MUSIC:`;
export type MusicSignalType = "play" | "pause" | "state";
export type MusicSignal = { type: MusicSignalType; playing: boolean; trackId: number; positionMs: number; lead: boolean };
/** 两边进度差多少以内就不去拖进度条（免得一卡一卡） */
export const MUSIC_DRIFT_MS = 2500;

export function encodeMusicSignal(signal: MusicSignal) {
  return `${MUSIC_PREFIX}${signal.type}:${signal.playing ? 1 : 0}:${signal.trackId}:${Math.max(0, Math.round(signal.positionMs))}:${signal.lead ? 1 : 0}`;
}

export function decodeMusicSignal(raw: string): MusicSignal | null {
  const match = /^(play|pause|state):([01]):(\d{1,15}):(\d{1,9}):([01])$/.exec(raw.slice(MUSIC_PREFIX.length));
  if (!match) return null;
  return { type: match[1] as MusicSignalType, playing: match[2] === "1", trackId: Number(match[3]), positionMs: Number(match[4]), lead: match[5] === "1" };
}

/** 收到 TA 的“现状”时要不要跟：我没在放，或者 TA 是创建房间的一边。点按钮的信号总是跟。 */
export function shouldAdoptMusic(signal: MusicSignal, minePlaying: boolean) {
  return signal.type !== "state" || !minePlaying || signal.lead;
}

/** 已经在放同一首时，要不要把进度拖到 TA 那里 */
export function needsMusicSeek(currentMs: number, wantedMs: number) {
  return Math.abs(currentMs - wantedMs) > MUSIC_DRIFT_MS;
}
