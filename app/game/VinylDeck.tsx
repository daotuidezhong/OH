"use client";

// 黑胶唱片机界面：左边是一方暗色的小舞台，放着唱片机和正在放的歌（唱片转、唱臂落下、进度可拖动）；
// 右边是唱片架：顶上是唱片来源（网易云），下面是歌单（默认只列能放的歌）。
// 播放本身（audio 元素、和 TA 一起听的同步）仍在 page.tsx，这里只负责画面和把操作交回去。

import { memo, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { canPlayTrack, PLAY_MODES, type PlayMode, type Playlist, type PlaylistTrack } from "./music";

type Props = {
  playlist: Playlist;
  currentTrack: PlaylistTrack | null;
  isPlaying: boolean;
  /** 点了还没响的那首（正在取播放地址、缓冲） */
  loadingTrackId?: number | null;
  volume: number;
  audioRef: RefObject<HTMLAudioElement | null>;
  /** 在自习室里、TA 也在：操作会同步给 TA */
  together: boolean;
  onPlay: (track: PlaylistTrack) => void;
  /** 鼠标移到一首歌上：可以先去取它的播放地址 */
  onHint?: (track: PlaylistTrack) => void;
  onToggle: () => void;
  onSkip: (offset: number) => void;
  onSeek: (seconds: number) => void;
  onVolume: (volume: number) => void;
  /** 唱片架顶上的唱片来源（网易云登录、歌单、搜索） */
  source?: ReactNode;
  /** 播放方式：点一下换下一种 */
  playMode?: PlayMode;
  onPlayMode?: () => void;
};

type Filter = "playable" | "all";

// 唱臂：和唱片用同一套坐标（整个机座 130 × 100，唱盘圆心 (52, 49.6)、唱片半径约 39）。
// 支点在右上 (112, 20)，臂长 64：放歌时转 37.4° 唱针正好落在离圆心 30 的唱纹上；停下时转回 -6.3° 搁在右边的托架上。
const ARM_PIVOT = { x: 112, y: 20 };
function Tonearm({ on }: { on: boolean }) {
  return <svg className={`deck-tonearm ${on ? "on" : ""}`} viewBox="0 0 130 100" aria-hidden="true">
    <defs>
      <linearGradient id="deck-arm-metal" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#8f8a84" /><stop offset=".45" stopColor="#f4f1ec" /><stop offset=".6" stopColor="#d9d4cd" /><stop offset="1" stopColor="#7d7872" />
      </linearGradient>
      <radialGradient id="deck-arm-base" cx=".38" cy=".35" r=".7">
        <stop offset="0" stopColor="#5c5853" /><stop offset=".7" stopColor="#2f2b28" /><stop offset="1" stopColor="#1c1917" />
      </radialGradient>
      <radialGradient id="deck-arm-cap" cx=".35" cy=".3" r=".75">
        <stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#cfc9c1" /><stop offset="1" stopColor="#77716b" />
      </radialGradient>
    </defs>
    {/* 托架：停着的时候唱臂搁在这里 */}
    <g className="deck-arm-rest">
      <rect x="113.4" y="57.5" width="4" height="6.5" rx="1" fill="#2a2522" />
      <path d="M112.2 57.6 h6.4 v1.4 a3.2 2.2 0 0 1 -6.4 0 z" fill="#b9b2a9" stroke="#2a2522" strokeWidth=".5" />
    </g>
    {/* 底座 */}
    <circle cx={ARM_PIVOT.x} cy={ARM_PIVOT.y} r="10.5" fill="#24201d" />
    <circle cx={ARM_PIVOT.x} cy={ARM_PIVOT.y} r="9" fill="url(#deck-arm-base)" stroke="#6e6a66" strokeWidth=".8" />
    {[45, 135, 225, 315].map((angle) => <circle key={angle} cx={ARM_PIVOT.x + 7 * Math.cos(angle * Math.PI / 180)} cy={ARM_PIVOT.y + 7 * Math.sin(angle * Math.PI / 180)} r=".7" fill="#8a847d" />)}
    {/* 转动的部分：在本地坐标里画，支点在原点，唱针在 (0, 64) */}
    <g className="deck-arm-swing">
      <g transform={`translate(${ARM_PIVOT.x} ${ARM_PIVOT.y})`}>
        {/* 配重 */}
        <rect x="-4.6" y="-17" width="9.2" height="10" rx="2" fill="url(#deck-arm-metal)" stroke="#2a2522" strokeWidth=".6" />
        <path d="M-4.6 -14 h9.2 M-4.6 -11.5 h9.2" stroke="#6f6a64" strokeWidth=".45" />
        <rect x="-1.1" y="-8" width="2.2" height="4" fill="#8f8a84" />
        {/* 臂管 */}
        <rect x="-1.5" y="-2" width="3" height="54" rx="1.5" fill="url(#deck-arm-metal)" stroke="#2a2522" strokeWidth=".5" />
        <path d="M-.3 0 v50" stroke="#ffffff" strokeOpacity=".7" strokeWidth=".5" />
        {/* 唱头壳：往里偏一点角度，唱针尖正好在 (0, 64) */}
        <g transform="rotate(22 0 64)">
          <path d="M-1.5 50 L-3.4 54 h6.8 L1.5 50 z" fill="#d9d4cd" stroke="#2a2522" strokeWidth=".45" />
          <rect x="-3.6" y="53.6" width="7.2" height="9" rx="1.2" fill="#2f2a27" stroke="#141110" strokeWidth=".5" />
          <rect x="-2.6" y="55" width="5.2" height="4.4" rx=".6" fill="#e2586b" />
          <path d="M3.6 55.5 h2.8 a1 1 0 0 1 0 2 h-2.8" fill="none" stroke="#cfc9c1" strokeWidth=".8" strokeLinecap="round" />
          <path d="M-.6 62.6 L0 64.2 L.6 62.6 z" fill="#f2c464" />
        </g>
      </g>
    </g>
    {/* 支点盖 */}
    <circle cx={ARM_PIVOT.x} cy={ARM_PIVOT.y} r="4.2" fill="url(#deck-arm-cap)" stroke="#2a2522" strokeWidth=".6" />
    <circle cx={ARM_PIVOT.x} cy={ARM_PIVOT.y} r="1.2" fill="#3a3531" />
  </svg>;
}

/** 网易云封面原图常有上千像素：按要显示的大小要一张小图，列表一下就出来 */
export function coverAt(url: string, size: number) {
  if (!/^https?:\/\/[^/]*music\.126\.net\//.test(url) || url.includes("param=")) return url;
  return `${url}${url.includes("?") ? "&" : "?"}param=${size}y${size}`;
}

const CRATE_FIRST = 150;
const CRATE_MORE = 200;

type CrateProps = {
  listRef: RefObject<HTMLOListElement | null>;
  name: string;
  tracks: PlaylistTrack[];
  numbers: Map<number, number>;
  currentId: number | null;
  loadingId: number | null;
  isPlaying: boolean;
  onPlay: (track: PlaylistTrack) => void;
  onToggle: () => void;
  onHint?: (track: PlaylistTrack) => void;
};

/**
 * 唱片架的歌单。单独拎出来并 memo：播放进度每秒变好几次，不让它带着几千行一起重画。
 * 几千首的歌单先画前 150 行，往下滚快到底了再接着画。
 */
const CrateList = memo(function CrateList({ listRef, name, tracks, numbers, currentId, loadingId, isPlaying, onPlay, onToggle, onHint }: CrateProps) {
  const currentAt = currentId === null ? -1 : tracks.findIndex((track) => track.id === currentId);
  const [limit, setLimit] = useState(CRATE_FIRST);
  const [listKey, setListKey] = useState(tracks);
  if (listKey !== tracks) {
    setListKey(tracks);
    setLimit(CRATE_FIRST);
  }
  const shownCount = Math.min(tracks.length, Math.max(limit, currentAt + 20));
  const hintTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(hintTimer.current), []);
  const hint = (track: PlaylistTrack) => {
    if (!onHint) return;
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => onHint(track), 120);
  };
  return <ol className="crate-list" ref={listRef} aria-label={`${name}，${tracks.length} 首`} onScroll={(event) => {
    const list = event.currentTarget;
    if (shownCount < tracks.length && list.scrollTop + list.clientHeight > list.scrollHeight - 600) setLimit(shownCount + CRATE_MORE);
  }}>
    {tracks.slice(0, shownCount).map((track) => {
      const current = currentId === track.id;
      const loading = loadingId === track.id;
      const playable = canPlayTrack(track);
      return <li key={track.id}>
        <button
          type="button"
          className={classes("crate-row", (current || loading) && "current", current && isPlaying && "playing", loading && "loading", !playable && "unavailable")}
          onClick={() => (current && playable ? onToggle() : onPlay(track))}
          onPointerEnter={() => { if (playable && !current) hint(track); }}
          aria-label={playable ? `${current && isPlaying ? "暂停" : "播放"} ${track.name}，${track.artist}` : `${track.name}，当前受网易云版权或会员限制`}
        >
          <span className="crate-index">{loading ? <span className="crate-spinner" aria-label="正在取唱片" /> : current && isPlaying ? <span className="crate-eq" aria-hidden="true"><i /><i /><i /></span> : String(numbers.get(track.id) ?? 0).padStart(2, "0")}</span>
          <span className="crate-cover">{track.cover ? <img src={coverAt(track.cover, 96)} alt="" loading="lazy" decoding="async" /> : null}</span>
          <span className="crate-text"><b>{track.name}</b><small>{track.artist}</small></span>
          <span className="crate-meta">{!playable ? <em>暂不可播</em> : track.duration ? formatClock(track.duration / 1000) : ""}</span>
        </button>
      </li>;
    })}
  </ol>;
});

function classes(...names: unknown[]) {
  return names.filter((name): name is string => typeof name === "string" && name !== "").join(" ");
}

export function formatClock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** 跟着 audio 元素走的进度（拖动进度条时先显示拖到的位置，松手再真正跳过去） */
function useProgress(audioRef: RefObject<HTMLAudioElement | null>, fallbackDuration: number) {
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const update = () => {
      setTime(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    update();
    const events = ["timeupdate", "loadedmetadata", "durationchange", "seeked", "emptied"] as const;
    for (const type of events) audio.addEventListener(type, update);
    return () => { for (const type of events) audio.removeEventListener(type, update); };
  }, [audioRef]);
  return { time, duration: duration || fallbackDuration };
}

// 播放方式的小图标：顺序（一条往右的箭头）、列表循环（两条首尾相接的箭头）、单曲循环（循环里一个 1）、随机（两条交叉的箭头）
function ModeIcon({ mode }: { mode: PlayMode }) {
  return <svg viewBox="0 0 20 20" aria-hidden="true" className="deck-icon deck-mode-icon">
    {mode === "order" && <><path d="M3 6h10M3 10h10M3 14h6" /><path d="M14 11.5l3 2.5-3 2.5" /><path d="M12 14h5" /></>}
    {(mode === "loop" || mode === "single") && <><path d="M4 9V8a3 3 0 0 1 3-3h9" /><path d="M13.5 2.5L16 5l-2.5 2.5" /><path d="M16 11v1a3 3 0 0 1-3 3H4" /><path d="M6.5 17.5L4 15l2.5-2.5" /></>}
    {mode === "single" && <path d="M9.2 8.6l1.3-.9v4.6" className="deck-mode-one" />}
    {mode === "shuffle" && <><path d="M3 6h2.5c3.5 0 5.5 8 9 8H17" /><path d="M3 14h2.5c1.4 0 2.5-1.3 3.4-3M11.1 9c.9-1.7 2-3 3.4-3H17" /><path d="M14.5 3.5L17 6l-2.5 2.5M14.5 11.5L17 14l-2.5 2.5" /></>}
  </svg>;
}

function Icon({ name }: { name: "prev" | "next" | "play" | "pause" | "volume" }) {
  const paths = {
    prev: "M5 4h2v12H5zM16 4v12L8 10z",
    next: "M13 4h2v12h-2zM4 4v12l8-6z",
    play: "M6 3.5v13l11-6.5z",
    pause: "M5 4h4v12H5zM11 4h4v12h-4z",
    volume: "M3 7h3l4-3v12l-4-3H3zM13 6.5c1.2.9 1.8 2 1.8 3.5s-.6 2.6-1.8 3.5M15 4c2 1.4 3 3.4 3 6s-1 4.6-3 6",
  } as const;
  return <svg viewBox="0 0 20 20" aria-hidden="true" className={`deck-icon deck-icon-${name}`}><path d={paths[name]} /></svg>;
}

export default function VinylDeck({ playlist, currentTrack, isPlaying, loadingTrackId = null, volume, audioRef, together, onPlay, onToggle, onSkip, onSeek, onVolume, onHint, source, playMode = "loop", onPlayMode }: Props) {
  const playableCount = playlist.tracks.filter(canPlayTrack).length;
  const loadingTrack = loadingTrackId === null ? null : playlist.tracks.find((track) => track.id === loadingTrackId) ?? (currentTrack?.id === loadingTrackId ? currentTrack : null);
  // 正在取的那首先上唱片机（封面、歌名），响了以后就是 currentTrack
  const shownTrack = loadingTrack ?? currentTrack;
  const [filter, setFilter] = useState<Filter>(playableCount ? "playable" : "all");
  const { time, duration } = useProgress(audioRef, (currentTrack?.duration ?? 0) / 1000);
  const [dragging, setDragging] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const shown = useMemo(() => (filter === "playable" ? playlist.tracks.filter(canPlayTrack) : playlist.tracks), [filter, playlist.tracks]);
  // 每首歌在歌单里是第几首：算一次（原来每行都在整张歌单里找一遍，几千首时很卡）
  const numbers = useMemo(() => new Map(playlist.tracks.map((track, index) => [track.id, index + 1])), [playlist.tracks]);
  const position = dragging ?? time;
  const progress = duration ? Math.min(1, position / duration) : 0;

  // 打开时把正在放的那张转到眼前
  useEffect(() => {
    // 只滚唱片架自己；scrollIntoView 会连外面的窗口一起滚
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(".crate-row.current");
    if (list && row) list.scrollTop = Math.max(0, row.offsetTop - list.offsetTop - list.clientHeight / 2 + row.offsetHeight / 2);
  }, [filter]);

  const commitSeek = () => {
    if (dragging !== null) onSeek(dragging);
    setDragging(null);
  };

  const [modeFlash, setModeFlash] = useState(0);
  const modeLabel = PLAY_MODES.find((item) => item.mode === playMode)?.label ?? "列表循环";
  const status = loadingTrack ? "正在取唱片" : isPlaying ? "正在播放" : currentTrack ? "已暂停" : "待机中";
  return <section className={classes("vinyl-deck", isPlaying && "is-playing")}>
    <div className="deck-stage">
      {/* 封面糊开当作舞台的灯光，换歌时颜色跟着变 */}
      {shownTrack?.cover && <img key={shownTrack.id} className="deck-ambient" src={coverAt(shownTrack.cover, 96)} alt="" aria-hidden="true" />}
      <header className="deck-stage-top">
        <span className={classes("deck-status", isPlaying && !loadingTrack && "on", loadingTrack && "busy")}><i aria-hidden="true" />{status}</span>
        {together && <span className="deck-together"><i aria-hidden="true">🧸</i> 和 TA 一起听</span>}
      </header>

      <div className="deck-stage-disc">
        <div className="deck-plinth">
          <div className="deck-platter">
            <div className={classes("deck-record", shownTrack && "current", isPlaying && !loadingTrack && "playing", loadingTrack && "loading")}>
              <span className="deck-label">{shownTrack?.cover ? <img src={coverAt(shownTrack.cover, 300)} alt="" /> : <b>OH</b>}</span>
            </div>
          </div>
          <Tonearm on={isPlaying} />
        </div>
      </div>

      <div className="deck-now">
        <span className="deck-now-cover" aria-hidden="true">{shownTrack?.cover ? <img src={coverAt(shownTrack.cover, 160)} alt="" /> : <i>♪</i>}</span>
        <div className="deck-now-text">
          <h2 title={shownTrack?.name}>{shownTrack?.name ?? "挑一张唱片吧"}</h2>
          <p>{shownTrack?.artist ?? `${playlist.name} · ${playableCount} 首能放`}</p>
        </div>
      </div>

      <div className="deck-progress">
        <input
          type="range" min={0} max={Math.max(1, duration)} step={0.5} value={Math.min(position, Math.max(1, duration))}
          disabled={!currentTrack || !duration}
          style={{ "--progress": `${progress * 100}%` } as React.CSSProperties}
          aria-label="播放进度"
          onChange={(event) => setDragging(Number(event.target.value))}
          onPointerUp={commitSeek} onKeyUp={commitSeek} onBlur={commitSeek}
        />
        <span>{formatClock(position)}</span>
        <span>{formatClock(duration)}</span>
      </div>

      <div className="deck-controls">
        {onPlayMode && <button type="button" className="deck-mode" onClick={() => { onPlayMode(); setModeFlash((count) => count + 1); }} aria-label={`播放方式：${modeLabel}，点一下切换`} title={`${modeLabel}（点一下切换）`}>
          <ModeIcon mode={playMode} /><span>{modeLabel}</span>
          {/* 切换后在按钮上方冒一下新的方式，过一会儿自己消失 */}
          {modeFlash > 0 && <em key={modeFlash} className="deck-mode-flash" aria-hidden="true">{modeLabel}</em>}
        </button>}
        <span className="deck-controls-main">
          <button type="button" onClick={() => onSkip(-1)} aria-label="上一首"><Icon name="prev" /></button>
          <button type="button" className="deck-play" onClick={onToggle} aria-label={isPlaying ? "暂停" : "播放"}><Icon name={isPlaying ? "pause" : "play"} /></button>
          <button type="button" onClick={() => onSkip(1)} aria-label="下一首"><Icon name="next" /></button>
        </span>
        <label className="deck-volume">
          <Icon name="volume" />
          <input type="range" min="0" max="1" step="0.05" value={volume} style={{ "--progress": `${volume * 100}%` } as React.CSSProperties} aria-label="音量" onChange={(event) => onVolume(Number(event.target.value))} />
        </label>
      </div>
    </div>

    <div className="deck-crate">
      {source}
      <header className="crate-head">
        <div className="crate-title"><h3 title={playlist.name}>{playlist.name}</h3><small>{playlist.tracks.length} 首 · {playableCount} 首能放</small></div>
        <div className="crate-filter" role="tablist" aria-label="唱片架筛选">
          <button type="button" role="tab" aria-selected={filter === "playable"} className={filter === "playable" ? "active" : ""} onClick={() => setFilter("playable")}>能放的 <i>{playableCount}</i></button>
          <button type="button" role="tab" aria-selected={filter === "all"} className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>全部 <i>{playlist.tracks.length}</i></button>
        </div>
      </header>
      <CrateList listRef={listRef} name={playlist.name} tracks={shown} numbers={numbers} currentId={currentTrack?.id ?? null} loadingId={loadingTrackId} isPlaying={isPlaying} onPlay={onPlay} onToggle={onToggle} onHint={onHint} />
    </div>
  </section>;
}
