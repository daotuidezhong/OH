import { INITIAL_JUICE, normalizeJuice, type JuiceState } from "./juice.ts";

export const POMODORO_FOCUS_MS = 25 * 60_000;
export const POMODORO_BREAK_MS = 5 * 60_000;
export const POMODORO_REWARD = 5;

export type PomodoroPhase = "focus" | "break";
export type PomodoroStatus = "idle" | "running" | "paused";

export type PomodoroState = {
  phase: PomodoroPhase;
  status: PomodoroStatus;
  endsAt: number | null;
  remainingMs: number;
  totalCycles: number;
  todayCycles: number;
  todayDate: string;
  earnedBerries: number;
  ripe: number;
  basket: number;
  ground: number[];
  // Elapsed break time in ms. Undefined = not rolled, -1 = no more visits.
  catAt?: number;
  carrying?: OrangeSource;
  drops: number[];
} & JuiceState;

export const INITIAL_POMODORO: PomodoroState = {
  phase: "focus",
  status: "idle",
  endsAt: null,
  remainingMs: POMODORO_FOCUS_MS,
  totalCycles: 0,
  todayCycles: 0,
  todayDate: "",
  earnedBerries: 0,
  ripe: 0,
  basket: 0,
  drops: [],
  ground: [0, 0, 0, 0, 0, 0],
  ...INITIAL_JUICE,
};

export function normalizePomodoro(saved: Partial<PomodoroState> | undefined, today: string): PomodoroState {
  const phase = saved?.phase === "break" ? "break" : "focus";
  const status = saved?.status === "running" || saved?.status === "paused" ? saved.status : "idle";
  const duration = phase === "focus" ? POMODORO_FOCUS_MS : POMODORO_BREAK_MS;
  const state: PomodoroState = {
    phase,
    status,
    endsAt: status === "running" && typeof saved?.endsAt === "number" ? saved.endsAt : null,
    remainingMs: Math.min(duration, Math.max(0, Number(saved?.remainingMs ?? duration))),
    totalCycles: Math.max(0, Math.floor(Number(saved?.totalCycles ?? 0))),
    todayCycles: saved?.todayDate === today ? Math.max(0, Math.floor(Number(saved?.todayCycles ?? 0))) : 0,
    todayDate: today,
    earnedBerries: Math.max(0, Math.floor(Number(saved?.earnedBerries ?? 0))),
    ripe: fruitCount(saved?.ripe),
    basket: Math.min(4, fruitCount(saved?.basket)),
    ground: INITIAL_POMODORO.ground.map((_, i) => fruitCount(saved?.ground?.[i])),
    drops: Array.isArray(saved?.drops) ? saved.drops.filter(x => Number.isFinite(x) && x >= 6 && x <= 226) : [],
    catAt: phase === "break" && Number.isFinite(saved?.catAt) ? saved?.catAt : undefined,
    carrying: saved?.carrying,
    ...normalizeJuice(saved, saved?.totalCycles),
  };
  const restored = returnOrange(state);
  return phase === "focus" ? dropRipe(restored) : restored;
}

export function getPomodoroRemaining(state: PomodoroState, now = Date.now()) {
  if (state.status !== "running" || state.endsAt === null) return state.remainingMs;
  return Math.max(0, state.endsAt - now);
}

export function startPomodoro(state: PomodoroState, now = Date.now()): PomodoroState {
  if (state.status === "running") return state;
  const duration = state.phase === "focus" ? POMODORO_FOCUS_MS : POMODORO_BREAK_MS;
  const remainingMs = state.remainingMs > 0 ? state.remainingMs : duration;
  return { ...state, status: "running", endsAt: now + remainingMs, remainingMs };
}

export function pausePomodoro(state: PomodoroState, now = Date.now()): PomodoroState {
  if (state.status !== "running") return state;
  return { ...state, status: "paused", endsAt: null, remainingMs: getPomodoroRemaining(state, now) };
}

export function resetPomodoro(state: PomodoroState): PomodoroState {
  return { ...dropRipe(returnOrange(state)), catAt: undefined, phase: "focus", status: "idle", endsAt: null, remainingMs: POMODORO_FOCUS_MS };
}

export function skipPomodoroBreak(state: PomodoroState): PomodoroState {
  return state.phase === "break" ? resetPomodoro(state) : state;
}

export function settlePomodoro(state: PomodoroState, today: string, now = Date.now()) {
  if (state.status !== "running" || state.endsAt === null || now < state.endsAt) {
    return { state, reward: 0, juiceBonus: 0, event: null as "focus" | "break" | null };
  }

  if (state.phase === "break") {
    return {
      state: resetPomodoro(state),
      reward: 0,
      juiceBonus: 0,
      event: "break" as const,
    };
  }

  const todayCycles = state.todayDate === today ? state.todayCycles + 1 : 1;
  const breakEndsAt = state.endsAt + POMODORO_BREAK_MS;
  const breakAlreadyFinished = now >= breakEndsAt;
  // 喝过橙汁攒下的加成，在这一次专注完成时一起发
  const reward = POMODORO_REWARD + state.juiceBonus;
  const completed: PomodoroState = {
    ...state,
    phase: "break",
    status: "running",
    catAt: undefined,
    endsAt: breakEndsAt,
    remainingMs: breakEndsAt - now,
    totalCycles: state.totalCycles + 1,
    todayCycles,
    todayDate: today,
    earnedBerries: state.earnedBerries + reward,
    ripe: state.ripe + 1,
    juiceBonus: 0,
  };
  return {
    state: breakAlreadyFinished ? resetPomodoro(completed) : completed,
    reward,
    juiceBonus: state.juiceBonus,
    event: "focus" as const,
  };
}

export function formatPomodoroTime(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function fruitCount(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export type OrchardAction = "pick" | "basket" | number;

export function harvestOrange(state: PomodoroState, action: OrchardAction): PomodoroState {
  const { ripe, basket, ground, oranges } = state;
  if (action === "pick") return dropRipe(state, Math.min(1, ripe));
  if (action === "basket") return basket ? { ...state, basket: 0, oranges: oranges + basket } : state;
  if (!ground[action]) return state;
  return { ...state, ground: ground.map((n, i) => i === action ? n - 1 : n), oranges: oranges + 1 };
}

// 旧存档可能积攒了多颗成熟果，按最低堆优先的顺序批量落地。
function dropRipe(state: PomodoroState, count = state.ripe): PomodoroState {
  if (!count) return state;
  const intoBasket = Math.min(4 - state.basket, count);
  const ground = [...state.ground];
  let left = count - intoBasket;
  while (left > 0) {
    const low = Math.min(...ground);
    const next = Math.min(...ground.filter(n => n > low));
    const slots = ground.filter(n => n === low).length;
    const step = Math.min(next - low, Math.max(1, Math.floor(left / slots)));
    for (let i = 0; i < ground.length && left > 0; i++) {
      if (ground[i] !== low) continue;
      ground[i] += step;
      left -= step;
    }
  }
  return { ...state, ripe: state.ripe - count, basket: state.basket + intoBasket, ground };
}


export type OrangeSource = "basket" | number | { drop: number };
export type CatAction =
  | { type: "schedule"; at: number }
  | { type: "visit" | "escape" | "cancel" }
  | { type: "take"; source: OrangeSource }
  | { type: "drop" | "collectDrop"; x: number };

export function scheduleCat(chance: number, time: number) {
  return chance < 0.35 ? 10000 + Math.floor(time * 236000) : -1;
}

function returnOrange(state: PomodoroState): PomodoroState {
  const source = state.carrying;
  if (source == null) return state;
  const next = { ...state, carrying: undefined };
  if (source === "basket") {
    if (state.basket < 4) return { ...next, basket: state.basket + 1 };
    return dropRipe({ ...next, ripe: next.ripe + 1 }, 1);
  }
  if (typeof source === "number") return { ...next, ground: next.ground.map((n,i) => i === source ? n+1 : n) };
  if (Number.isFinite(source.drop) && source.drop >= 6 && source.drop <= 226)
    return { ...next, drops: [...next.drops, source.drop] };
  return next;
}

export function orchardCat(state: PomodoroState, action: CatAction, now: number): PomodoroState {
  if (action.type === "cancel") return returnOrange(state);
  if (action.type === "collectDrop") {
    const index = state.drops.indexOf(action.x);
    return index < 0 ? state : { ...state, drops: state.drops.filter((_,i) => i !== index), oranges: state.oranges + 1 };
  }
  if (state.phase !== "break" || state.status !== "running" || !state.endsAt ||
      now >= state.endsAt || state.endsAt - now > POMODORO_BREAK_MS) return state;
  switch (action.type) {
    case "schedule":
      return state.catAt === undefined ? { ...state, catAt: action.at } : state;
    case "visit":
      return { ...state, catAt: -1 };
    case "take": {
      if (state.carrying != null) return state;
      const source = action.source;
      const next = { ...state, carrying: source };
      if (source === "basket") return state.basket ? { ...next, basket: state.basket - 1 } : state;
      if (typeof source === "number") {
        if (!state.ground[source]) return state;
        return { ...next, ground: state.ground.map((n,i) => i === source ? n-1 : n) };
      }
      const index = state.drops.indexOf(source.drop);
      return index < 0 ? state : { ...next, drops: state.drops.filter((_,i) => i !== index) };
    }
    case "drop":
      return state.carrying == null ? state : { ...state, carrying: undefined, drops: [...state.drops, action.x] };
    case "escape":
      return { ...state, carrying: undefined };
  }
}

/** A new day starts at zero finished cycles; a timer that is still running keeps going. */
export function rollPomodoroDay(state: PomodoroState, today: string): PomodoroState {
  return state.todayDate === today ? state : { ...state, todayDate: today, todayCycles: 0 };
}
