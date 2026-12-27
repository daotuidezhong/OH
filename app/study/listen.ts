// 水晶球里的一起听：一个人换唱片，两边的唱片机一起换；落针以后两边放到同一处。
// 网易云的歌沿用自习室那套信号和对表（见 protocol.ts），小屋自带的老唱片只报第几首、放到哪。
import { createMusicClock, decodeMusicClock, decodeMusicSignal, encodeMusicPing, encodeMusicPong, encodeMusicSignal, MUSIC_CLOCK_PREFIX, MUSIC_PREFIX, shouldAdoptMusic, type MusicSignal } from "./protocol.ts";

/** swap：刚选了一张，正在换；play：唱针落下了；state：你进来时我正放着；stop：停了 */
export type TuneAction = "swap" | "play" | "state" | "stop";
export type ListenFrame =
  /** 网易云的歌。w 大于 0：正在换唱片，是两个人一起数的第几次换 */
  | { t: "music"; m: string; w: number }
  /** 小屋自带的老唱片：第 i 首，放到第 p 毫秒 */
  | { t: "tune"; a: TuneAction; i: number; p: number; w: number };
export type ListenNow = { playing: boolean; buffering?: boolean; trackId: number | null; positionMs: number; following?: boolean };

const TUNE_ACTIONS = new Set<unknown>(["swap", "play", "state", "stop"]);
const whole = (value: unknown, low: number, high: number): value is number => Number.isSafeInteger(value) && Number(value) >= low && Number(value) <= high;

export function readListen(value: Record<string, unknown>): ListenFrame | null {
  const w = value.w ?? 0;
  if (!whole(w, 0, 1e6)) return null;
  if (value.t === "music" && typeof value.m === "string" && value.m.length <= 80) {
    const { m } = value;
    return (m.startsWith(MUSIC_PREFIX) && decodeMusicSignal(m)) || (m.startsWith(MUSIC_CLOCK_PREFIX) && decodeMusicClock(m)) ? { t: "music", m, w } : null;
  }
  if (value.t === "tune" && TUNE_ACTIONS.has(value.a) && whole(value.i, 0, 99) && whole(value.p, -2000, 3_600_000)) return { t: "tune", a: value.a as TuneAction, i: value.i, p: value.p, w };
  return null;
}

/** 对方说换唱片，却一直没放起来：等这么久就算了 */
export const SWAP_WAIT_MS = 30_000;

type ListenOptions = {
  send: (frame: ListenFrame) => void;
  /** 我是不是生成同步码的那一边：两边各说各的时听它的 */
  lead: () => boolean;
  getNow: () => ListenNow;
  /** 小屋自带的老唱片是不是正在我这边响 */
  tunePlaying: () => boolean;
  onSignal: (signal: MusicSignal, timing: { positionAt: number }) => Promise<string>;
  onClock: (sample: { trackId: number; positionMs: number; at: number; rtt: number }) => number | null;
  /** 对方正在换这首：我这边先静下来，跟着换 */
  onSwap: (trackId: number) => void;
  /** 对方换到一半没下文了 */
  onSwapLost: () => void;
  onTune: (frame: Extract<ListenFrame, { t: "tune" }>) => void;
  /** 跟着放完一条信号：说了什么、是不是跟着换唱片放的 */
  onSaid: (signal: MusicSignal, said: string, swapped: boolean) => void;
  now?: () => number;
};

export function createListen({ send, lead, getNow, tunePlaying, onSignal, onClock, onSwap, onSwapLost, onTune, onSaid, now = () => performance.now() }: ListenOptions) {
  const clock = createMusicClock();
  const fresh = () => ({ trackId: -1, samples: 0, drift: Infinity });
  let seen = fresh();
  let on = false;
  let lastPing = -Infinity;
  let latest = 0;
  /** 换到第几次了：两个人几乎同时换时，靠它分出先后 */
  let turn = 0;
  /** 我自己正在换 */
  let mine = false;
  /** 对方正在换：什么时候说的 */
  let theirs: number | null = null;

  /** 后换的算；真的撞在一起，听生成同步码的那一边 */
  const follow = (w: number) => {
    const yes = w > turn || (w === turn && !(mine && lead()));
    turn = Math.max(turn, w);
    if (yes) mine = false;
    return yes;
  };
  const lose = () => { if (theirs === null) return; theirs = null; onSwapLost(); };

  return {
    /** 对方刚连上（或者重新进来了） */
    begin() {
      lose();
      on = true;
      turn = 0;
      clock.reset();
      seen = fresh();
      const playing = getNow();
      if (playing.playing && playing.trackId !== null) this.signal({ type: "state", playing: true, trackId: playing.trackId, positionMs: playing.positionMs });
    },
    end() { on = false; latest += 1; lose(); },
    /** 我这边放、停、跳了 */
    signal(signal: Omit<MusicSignal, "lead">) {
      if (signal.type !== "cue") mine = false;
      if (on) send({ t: "music", m: encodeMusicSignal({ ...signal, lead: lead() }), w: 0 });
    },
    /** 我选了一张网易云的，正在换 */
    swap(trackId: number) {
      mine = true;
      theirs = null;
      latest += 1;
      if (on) send({ t: "music", m: encodeMusicSignal({ type: "cue", playing: false, trackId, positionMs: 0, lead: lead() }), w: (turn += 1) });
    },
    /** 我动了小屋自带的老唱片 */
    tune(a: TuneAction, i: number, p: number) {
      mine = a === "swap";
      if (mine) { theirs = null; latest += 1; }
      if (on) send({ t: "tune", a, i, p, w: mine ? (turn += 1) : 0 });
    },
    handle(frame: ListenFrame) {
      if (!on) return;
      const at = now();
      if (frame.t === "tune") {
        if (frame.a === "swap") { if (!follow(frame.w)) return; theirs = null; latest += 1; }
        else if (mine || (frame.a === "state" && lead() && (getNow().playing || tunePlaying()))) return;
        onTune(frame);
        return;
      }
      if (frame.m.startsWith(MUSIC_CLOCK_PREFIX)) {
        const asked = decodeMusicClock(frame.m);
        if (asked?.type === "ping") {
          const mineNow = getNow();
          if (mineNow.playing && !mineNow.following && !mineNow.buffering && mineNow.trackId !== null) send({ t: "music", m: encodeMusicPong(asked.id, mineNow.trackId, mineNow.positionMs), w: 0 });
        } else if (asked) {
          const sample = clock.pong(asked.id, at);
          if (!sample?.trusted) return;
          const drift = onClock({ trackId: asked.trackId, positionMs: asked.positionMs + sample.rtt / 2, at, rtt: sample.rtt });
          if (drift !== null) seen = { trackId: asked.trackId, samples: seen.trackId === asked.trackId ? seen.samples + 1 : 1, drift: Math.abs(drift) };
        }
        return;
      }
      const signal = decodeMusicSignal(frame.m);
      if (!signal) return;
      if (frame.w > 0) {
        if (!follow(frame.w)) return;
        theirs = at;
        latest += 1;
        onSwap(signal.trackId);
        return;
      }
      const timing = { positionAt: at - clock.oneWay() };
      if (signal.type === "cue") { void onSignal(signal, timing); return; }
      // 我自己正在换：换好了对方会跟过来，这会儿不去理会
      if (mine || !shouldAdoptMusic(signal, getNow().playing || tunePlaying())) return;
      const swapped = theirs !== null;
      theirs = null;
      const current = ++latest;
      void onSignal(signal, timing).then((said) => { if (current === latest) onSaid(signal, said, swapped); });
    },
    /** 隔一小会儿叫一次：跟着放的时候问问对方放到哪了，刚换歌时问得勤 */
    tick() {
      if (!on) return;
      const at = now();
      if (theirs !== null && at - theirs > SWAP_WAIT_MS) lose();
      const playing = getNow();
      if (!playing.playing || !playing.following || playing.trackId === null) return;
      const settled = seen.trackId === playing.trackId && seen.samples >= 3 && seen.drift <= 150;
      if (at - lastPing < (settled ? 4000 : 1500)) return;
      lastPing = at;
      send({ t: "music", m: encodeMusicPing(clock.ping(at)), w: 0 });
    },
  };
}
