import { useCallback, useEffect, useEffectEvent, useRef, useState, type CSSProperties, type RefObject } from "react";
import { message as neteaseError } from "./NeteaseShelf";
import { useGlobeDiary, type DiaryStorage } from "./useGlobeDiary";
import { useGlobeListen } from "./useGlobeListen";
import type { MusicLink, MusicNow, MusicTiming, StudyBridge } from "../study/StudyRoom";
import { readListen, type ListenFrame, type TuneAction } from "../study/listen";
import type { MusicSignal } from "../study/protocol";
import { readCook, readDish, readSpot, type GlobeSpot } from "../study/diary";
import { readPicks, seasoningItems, type FoodId, type PantryStock, type SeasoningId, type SeasoningInventory } from "./pantry";
import { canPlayTrack, type NeteaseAccount, type NeteasePlaylist, type Playlist, type PlaylistTrack } from "./music";

/** 水晶球页面（public/snowglobe/，由 snowglobe/ 打包）发过来的消息 */
export type GlobeMessage =
  | { t: "ready" | "close" | "refresh" | "login" | "toggle" }
  | { t: "tracks"; id: string }
  | { t: "search"; q: string; page: number }
  | { t: "cue"; id: number }
  | { t: "play"; list: string; id: number }
  | { t: "sound"; on: boolean }
  | { t: "gain"; v: number }
  | { t: "volume"; v: number; done: boolean }
  | { t: "book"; on: boolean }
  | { t: "write"; text: string; done: boolean }
  | { t: "ink"; s: string; done: true }
  | { t: "ink"; s: string; done: false; from: number; count: number }
  | { t: "erase"; id: string }
  | { t: "read"; ids: string[] }
  /** 我在小屋里走到哪了；null：没进去，或者出来了 */
  | { t: "here"; at: GlobeSpot | null }
  /** 厨房里选了什么、每一刀切在哪 */
  | { t: "cook"; s: string; own?: boolean }
  /** 做好的菜摆在哪、是怎么做的 */
  | { t: "dish"; v: number; l: string; s: string[] }
  /** 从冰箱拿走几样；重新选的时候，没用上的放回去 */
  | { t: "take" | "put"; items: Partial<Record<FoodId, number>> }
  | { t: "season"; id: SeasoningId }
  /** 我动了小屋自带的老唱片：第 i 首，放到第 p 毫秒 */
  | { t: "tune"; a: TuneAction; i: number; p: number };

const GLOBE_TYPES = new Set(["ready", "close", "refresh", "login", "toggle", "tracks", "search", "cue", "play", "sound", "gain", "volume", "book", "write", "ink", "erase", "read", "here", "tune", "cook", "dish", "take", "put", "season"]);

export function readGlobeMessage(data: unknown): GlobeMessage | null {
  if (!data || typeof data !== "object" || (data as { ohGlobe?: unknown }).ohGlobe !== 1) return null;
  const message = data as GlobeMessage;
  if (!GLOBE_TYPES.has(message.t)) return null;
  if ((message.t === "cue" || message.t === "play") && !Number.isFinite(message.id)) return null;
  if ((message.t === "tracks" || message.t === "play") && typeof (message.t === "play" ? message.list : message.id) !== "string") return null;
  if (message.t === "search" && (typeof message.q !== "string" || !message.q.trim() || !Number.isSafeInteger(message.page) || message.page < 0)) return null;
  if ((message.t === "gain" || message.t === "volume") && !Number.isFinite(message.v)) return null;
  if (message.t === "write" && (typeof message.text !== "string" || message.text.length > 2000)) return null;
  if (message.t === "ink" && (typeof message.s !== "string" || message.s.length > 10_000 || (message.done !== true && !(Number.isSafeInteger(message.from) && Number.isSafeInteger(message.count))))) return null;
  if (message.t === "read" && !(Array.isArray(message.ids) && message.ids.length <= 100 && message.ids.every((id) => typeof id === "string"))) return null;
  if (message.t === "here" && message.at !== null && !readSpot(message.at)) return null;
  if (message.t === "cook" && readCook(message.s) === null) return null;
  if (message.t === "dish" && !(Array.isArray(message.s) && message.s.length <= 9 && ["", ...message.s].every((s) => readDish({ v: message.v, l: message.l, s })))) return null;
  if (message.t === "season" && !seasoningItems.some((item) => item.id === message.id)) return null;
  if ((message.t === "take" || message.t === "put") && !readPicks(message.items)) return null;
  if (message.t === "tune" && readListen({ ...message }) === null) return null;
  if (message.t === "erase" && typeof message.id !== "string") return null;
  return message;
}

/** 默认唱片在面板上的编号：账号里可能也有同一张歌单，要分得开 */
export const DEFAULT_LIST = "default";
/** 搜歌的结果在面板上是单独的一张 */
export const SEARCH_LIST = "search";

/** 对方放的歌不在我这张歌单里：单独列一张放在最前面，这样我也能停、能接着放 */
export function togetherList(playlist: Playlist | null, track: PlaylistTrack | null) {
  if (!track || playlist?.tracks.some((item) => item.id === track.id)) return null;
  return { id: `now:${track.id}`, name: "和 TA 一起听", count: 1, cover: httpsCover(track) };
}

/** 面板上能选的歌单：和自习室的唱片柜一样，默认唱片在最前面，后面是账号里的全部歌单 */
export function globeLists(defaultPlaylist: Playlist | null, mine: NeteasePlaylist[]) {
  const first = defaultPlaylist ? [{ id: DEFAULT_LIST, name: "默认唱片", count: defaultPlaylist.tracks.length, cover: defaultPlaylist.tracks[0]?.cover ?? "" }] : [];
  return [...first, ...mine.map((list) => ({ id: String(list.id), name: list.name, count: list.trackCount, cover: list.cover ?? "" }))];
}

/** 正在放的是面板上的哪一张 */
export function globeListId(playlist: Playlist | null, defaultPlaylist: Playlist | null) {
  if (!playlist) return "";
  if (playlist === defaultPlaylist) return DEFAULT_LIST;
  return String(playlist.id).startsWith("search:") ? SEARCH_LIST : String(playlist.id);
}

function httpsCover(track: PlaylistTrack) {
  return (track.cover ?? "").replace(/^http:/, "https:");
}

export function globeTracks(tracks: PlaylistTrack[]) {
  return tracks.map((track) => ({ id: track.id, name: track.name, artist: track.artist, cover: httpsCover(track), duration: track.duration, ok: canPlayTrack(track) }));
}

/** 水晶球页面不进公开仓库，有的安装包里可能没有：没有就不放入口，免得点开是空的 */
export function useSnowGlobeAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    void fetch("/snowglobe/index.html", { signal: request.signal }).then((response) => {
      setAvailable(response.ok && (response.headers.get("content-type") ?? "").includes("text/html"));
      request.abort();
    }).catch(() => undefined);
    return () => request.abort();
  }, []);
  return available;
}

type Props = {
  open: boolean;
  /** 被点的那颗水晶球在画面里的位置：画面从它那里展开 */
  origin: DOMRect | null;
  api?: NeteaseAccount;
  defaultPlaylist: Playlist | null;
  /** 正在用的那张歌单（自习室里选的也算） */
  playlist: Playlist | null;
  currentTrack: PlaylistTrack | null;
  isPlaying: boolean;
  loading: boolean;
  audioRef: RefObject<HTMLAudioElement | null>;
  /** 登录窗口开着：关掉以后重新看一眼有没有登录 */
  shelfOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
  onToggle: () => void;
  /** 选好了歌、正在换唱片：先把正在响的停下来，新歌的地址先取好 */
  onCue: (trackId: number | null) => void;
  /** 唱针落下：开始放。放不出来时返回 false */
  onPlay: (playlist: Playlist | null, track: PlaylistTrack) => Promise<boolean | null | undefined>;
  /** 换到一半就走了：把背景音乐还回来 */
  onAbandonCue: () => void;
  /** 小屋自己的老唱片、八音盒响起来（true）或停下（false） */
  onOwnSound: (on: boolean) => void;
  /** 离唱片机多远、在不在屋里：0–1 */
  onGain: (gain: number) => void;
  /** 唱片机的音量（和自习室的滑杆是同一个）：0–1 */
  volume: number;
  /** “小屋音效”开着没有：关了，球里壁炉的火声也不响 */
  soundOn: boolean;
  /** 功放上的旋钮在转；done 是松手了，这时才记下来 */
  onVolume: (level: number, done: boolean) => void;
  /** 和自习室共用的配对与同步通道 */
  study?: StudyBridge;
  /** 一起听：和自习室用的是同一套 */
  registerMusicLink: (send: MusicLink | null) => void;
  getMusicNow: () => MusicNow;
  onMusicSignal: (signal: MusicSignal, timing: MusicTiming) => Promise<string>;
  onMusicClock: (sample: { trackId: number; positionMs: number; at: number; rtt: number }) => number | null;
  /** 日记存在哪 */
  storage: DiaryStorage;
  /** 冰箱里有什么：地里收的加上店里买的 */
  pantry: PantryStock;
  seasonings: SeasoningInventory;
  onSeasoning: (id: SeasoningId) => void;
  /** 从冰箱拿走；back 是没用上、放回去 */
  onPantry: (items: Partial<Record<FoodId, number>>, back: boolean) => void;
};

const KEEP_MS = 4 * 60_000;
/** 画面从水晶球那里展开要 1.1 秒（见 .snowglobe-layer）。加载 3D 场景会占满主线程，等展开完再开始，动画才不会卡在半路 */
const UNFOLD_MS = 1150;
const LISTS_FRESH_MS = 5 * 60_000;

export default function SnowGlobe(props: Props) {
  const { open, origin, api, defaultPlaylist, playlist, currentTrack, isPlaying, loading, audioRef, shelfOpen, volume, soundOn } = props;
  const frame = useRef<HTMLIFrameElement>(null);
  const [mounted, setMounted] = useState(false);
  const [unfolded, setUnfolded] = useState(false);
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [mine, setMine] = useState<NeteasePlaylist[]>([]);
  /** 登录失效、网络不通时的原因，写在面板上 */
  const [problem, setProblem] = useState("");
  /** 歌单重新取过一遍的次数：变了，球里记着的歌曲就都不算数 */
  const [revision, setRevision] = useState(0);
  const account = useRef("");
  const listsAt = useRef(0);
  const loaded = useRef(new Map<string, Playlist>());
  const found = useRef<{ q: string; page: number; more: boolean; playlist: Playlist } | null>(null);
  const searchAsk = useRef(0);
  const cued = useRef(false);

  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (!open || unfolded) return;
    const timer = window.setTimeout(() => setUnfolded(true), UNFOLD_MS);
    return () => window.clearTimeout(timer);
  }, [open, unfolded]);

  const post = useCallback((message: Record<string, unknown>) => {
    frame.current?.contentWindow?.postMessage({ ohHost: 1, ...message }, window.location.origin);
  }, []);

  const sendListen = useRef<(frame: ListenFrame) => void>(() => undefined);
  const listen = useGlobeListen({
    post,
    send: sendListen,
    now: props.getMusicNow,
    onSignal: props.onMusicSignal,
    onClock: props.onMusicClock,
    register: props.registerMusicLink,
    onHush: (trackId) => { cued.current = false; props.onCue(trackId); },
    onAbandon: props.onAbandonCue,
    async find(trackId) {
      const known = [...(defaultPlaylist?.tracks ?? []), ...(playlist?.tracks ?? [])].find((track) => track.id === trackId) ?? await api?.track(trackId);
      return known ? globeTracks([known])[0] : null;
    },
  });
  const diary = useGlobeDiary({ active: open && ready, bridge: props.study, storage: props.storage, post, listen });
  useEffect(() => { sendListen.current = diary.listen; });

  const refresh = useCallback(async (force = false) => {
    if (!api) return;
    try {
      const nickname = (await api.status())?.nickname ?? "";
      const switched = nickname !== account.current;
      account.current = nickname;
      setSignedIn(Boolean(nickname));
      if (switched) { listsAt.current = 0; setMine([]); }
      if (nickname && !force && Date.now() - listsAt.current < LISTS_FRESH_MS) return;
      if (switched || force || !nickname) {
        loaded.current.clear();
        if (switched) found.current = null;
      }
      if (nickname) {
        const lists = await api.playlists();
        if (account.current !== nickname) return;
        setMine(lists);
        listsAt.current = Date.now();
      }
      setProblem("");
      if (switched || force) setRevision((value) => value + 1);
    } catch (error) {
      // 已经有的歌单先留着，下次打开面板再试
      setProblem(neteaseError(error));
    }
  }, [api]);

  // 离开后先留着，几分钟内再进来不用重新加载；太久没回来就收掉，把显存还回去
  useEffect(() => {
    if (open || !mounted) return;
    const timer = window.setTimeout(() => { setMounted(false); setUnfolded(false); setReady(false); }, KEEP_MS);
    return () => window.clearTimeout(timer);
  }, [open, mounted]);

  const leave = useEffectEvent(() => {
    if (cued.current) { cued.current = false; props.onAbandonCue(); }
    props.onGain(1);
  });
  useEffect(() => {
    if (!ready) return;
    post({ t: "sleep", on: !open });
    if (open) frame.current?.focus();
    else leave();
  }, [open, ready, post]);

  // 自习室（或主屋）的唱片柜开过：可能登录、换账号、退出、刷新过，进球里时重新取一遍
  const shelfUsed = useRef(false);
  useEffect(() => {
    if (shelfOpen) { shelfUsed.current = true; return; }
    if (!open || !ready) return;
    const force = shelfUsed.current;
    shelfUsed.current = false;
    const timer = window.setTimeout(() => { void refresh(force); if (force) frame.current?.focus(); }, 0);
    return () => window.clearTimeout(timer);
  }, [open, ready, refresh, shelfOpen]);

  useEffect(() => {
    if (!ready) return;
    const together = togetherList(playlist, currentTrack);
    post({
      t: "state",
      lists: [...(together ? [together] : []), ...globeLists(defaultPlaylist, mine)],
      account: Boolean(api),
      signed: signedIn,
      problem,
      rev: revision,
      listId: together?.id ?? globeListId(playlist, defaultPlaylist),
      track: currentTrack ? { id: currentTrack.id, name: currentTrack.name, artist: currentTrack.artist, cover: httpsCover(currentTrack), duration: currentTrack.duration } : null,
      playing: isPlaying,
      loading,
      volume,
      quiet: !soundOn,
    });
  }, [api, currentTrack, defaultPlaylist, isPlaying, loading, mine, playlist, post, problem, ready, revision, signedIn, soundOn, volume]);

  const { pantry, seasonings } = props;
  useEffect(() => { if (ready) post({ t: "pantry", stock: pantry, seasonings }); }, [pantry, post, ready, seasonings]);

  // 自习室里搜出来、正在放的那一批歌，球里也接着能翻
  useEffect(() => {
    if (!ready || !playlist || !String(playlist.id).startsWith("search:") || playlist === found.current?.playlist) return;
    const q = playlist.name.replace(/^搜索：/, "");
    found.current = { q, page: 0, more: false, playlist };
    post({ t: "found", q, page: 0, more: false, tracks: globeTracks(playlist.tracks) });
  }, [playlist, post, ready, revision]);

  // 唱臂跟着真实的播放进度走
  useEffect(() => {
    if (!ready || !open || !currentTrack) return;
    const send = () => {
      const audio = audioRef.current;
      if (audio) post({ t: "clock", pos: audio.currentTime, dur: Number.isFinite(audio.duration) ? audio.duration : 0 });
    };
    send();
    const timer = window.setInterval(send, 1000);
    return () => window.clearInterval(timer);
  }, [audioRef, currentTrack, isPlaying, open, post, ready]);

  async function getPlaylist(id: string, kept?: Playlist) {
    if (id.startsWith("now:") && currentTrack) return { id, name: "", trackCount: 1, tracks: [currentTrack] };
    if (id === DEFAULT_LIST && defaultPlaylist) return defaultPlaylist;
    if (id === SEARCH_LIST && found.current) return found.current.playlist;
    if (kept) return kept;
    if (!api || !Number.isSafeInteger(Number(id))) throw new Error("这张歌单现在打不开");
    const tracks = await api.tracks(Number(id));
    loaded.current.set(id, tracks);
    return tracks;
  }

  // 和自习室的搜索一样；翻下一页时接在后面，这样放完一首能一直往下放
  async function search(q: string, page: number) {
    const ask = ++searchAsk.current;
    try {
      if (!api) throw new Error("请先连接网易云音乐");
      const { playlist: result, more } = await api.search(q, page);
      if (ask !== searchAsk.current) return;
      const before = page > 0 && found.current?.q === q ? found.current.playlist.tracks : [];
      const seen = new Set(before.map((track) => track.id));
      const tracks = [...before, ...result.tracks.filter((track) => !seen.has(track.id))];
      found.current = { q, page, more, playlist: { ...result, id: `search:${q}:${page}`, trackCount: tracks.length, tracks } };
      post({ t: "found", q, page, more, tracks: globeTracks(tracks) });
    } catch (error) {
      if (ask === searchAsk.current) post({ t: "found", q, page, error: neteaseError(error) });
    }
  }

  // 换好了唱片却放不出来：跟着换的那边也别干等
  function giveUp(id: number) {
    post({ t: "fail", id });
    listen.failed(id);
    props.onAbandonCue();
  }

  const onMessage = useEffectEvent((event: MessageEvent) => {
    if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== window.location.origin) return;
    const message = readGlobeMessage(event.data);
    if (!message) return;
    if (message.t === "ready") { setReady(true); return; }
    if (!open) return;
    switch (message.t) {
      case "close": props.onClose(); break;
      case "refresh": void refresh(); break;
      case "login": props.onLogin(); break;
      case "toggle": props.onToggle(); break;
      case "sound": listen.own(message.on === true); props.onOwnSound(message.on); break;
      case "tune": listen.tune(message.a, message.i, message.p); break;
      case "gain": props.onGain(Math.min(1, Math.max(0, message.v))); break;
      case "book": diary.opened(message.on === true); break;
      case "write": diary.write(message.text, message.done === true); break;
      case "ink": if (message.done) diary.writeHand(message.s); else diary.hand(message.from, message.count, message.s); break;
      case "erase": diary.erase(message.id); break;
      case "here": diary.here(readSpot(message.at)); break;
      case "cook": diary.cook(message.s, message.own === true); break;
      case "dish": diary.dish({ v: message.v, l: message.l, s: message.s }); break;
      case "take": case "put": props.onPantry(message.items, message.t === "put"); break;
      case "season": props.onSeasoning(message.id); break;
      case "read": diary.read(message.ids); break;
      case "volume": props.onVolume(Math.min(1, Math.max(0, message.v)), message.done === true); break;
      case "cue": cued.current = message.id > 0; if (cued.current) listen.swap(message.id); props.onCue(message.id > 0 ? message.id : null); break;
      case "tracks": {
        const { id } = message;
        void getPlaylist(id)
          .then((list) => post({ t: "tracks", id, tracks: globeTracks(list.tracks) }))
          .catch((error: unknown) => post({ t: "tracks", id, error: neteaseError(error) }));
        break;
      }
      case "search": void search(message.q.trim().slice(0, 100), message.page); break;
      case "play": {
        const { list, id } = message;
        cued.current = false;
        void getPlaylist(list, loaded.current.get(list)).then(async (chosen) => {
          const track = chosen.tracks.find((item) => item.id === id);
          const played = track ? await props.onPlay(list.startsWith("now:") ? (playlist === defaultPlaylist ? null : playlist) : chosen === defaultPlaylist ? null : chosen, track) : false;
          if (played === false) giveUp(id);
        }).catch(() => giveUp(id));
        break;
      }
    }
  });
  useEffect(() => {
    if (!mounted) return;
    const listener = (event: MessageEvent) => onMessage(event);
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, [mounted]);

  if (!mounted) return null;
  const style = origin ? { "--globe-x": `${origin.left + origin.width / 2}px`, "--globe-y": `${origin.top + origin.height * .42}px` } as CSSProperties : undefined;
  return (
    <section className={`snowglobe-layer ${open ? "is-open" : ""}`} style={style} aria-label="圣诞水晶球" aria-hidden={!open} inert={!open}>
      {!ready && <p className="snowglobe-wait" aria-hidden="true">正在点亮小屋…</p>}
      {unfolded && <iframe ref={frame} src="/snowglobe/index.html" title="圣诞水晶球" allow="autoplay; fullscreen" />}
      {!ready && <button type="button" className="snowglobe-back" onClick={props.onClose}>回小屋</button>}
    </section>
  );
}
