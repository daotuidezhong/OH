"use client";

// 黑胶唱片机界面：左边一台唱片机（唱片转、唱臂落下、进度可拖动），右边一排唱片架（默认只列能放的歌）。
// 播放本身（audio 元素、和 TA 一起听的同步）仍在 page.tsx，这里只负责画面和把操作交回去。

import { useEffect, useRef, useState, type RefObject } from "react";
import { canPlayTrack, type Playlist, type PlaylistTrack } from "./music";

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
  onToggle: () => void;
  onSkip: (offset: number) => void;
  onSeek: (seconds: number) => void;
  onVolume: (volume: number) => void;
};

type Filter = "playable" | "all";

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

export default function VinylDeck({ playlist, currentTrack, isPlaying, loadingTrackId = null, volume, audioRef, together, onPlay, onToggle, onSkip, onSeek, onVolume }: Props) {
  const playableCount = playlist.tracks.filter(canPlayTrack).length;
  const loadingTrack = loadingTrackId === null ? null : playlist.tracks.find((track) => track.id === loadingTrackId) ?? (currentTrack?.id === loadingTrackId ? currentTrack : null);
  // 正在取的那首先上唱片机（封面、歌名），响了以后就是 currentTrack
  const shownTrack = loadingTrack ?? currentTrack;
  const [filter, setFilter] = useState<Filter>(playableCount ? "playable" : "all");
  const { time, duration } = useProgress(audioRef, (currentTrack?.duration ?? 0) / 1000);
  const [dragging, setDragging] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const shown = filter === "playable" ? playlist.tracks.filter(canPlayTrack) : playlist.tracks;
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

  return <section className={`vinyl-deck ${isPlaying ? "is-playing" : ""}`}>
    <div className="deck-turntable">
      {together && <span className="deck-together"><i aria-hidden="true">🧸</i> 和 TA 一起听</span>}
      <div className="deck-plinth">
        <div className="deck-platter">
          <div className={classes("deck-record", shownTrack && "current", isPlaying && !loadingTrack && "playing", loadingTrack && "loading")}>
            <span className="deck-label">{shownTrack?.cover ? <img src={shownTrack.cover} alt="" /> : <b>OH</b>}</span>
          </div>
        </div>
        <span className={`deck-arm ${isPlaying ? "on" : ""}`} aria-hidden="true"><i /></span>
        <span className="deck-light" aria-hidden="true" />
      </div>

      <div className="deck-now">
        <small>{loadingTrack ? "正在取唱片…" : isPlaying ? "NOW SPINNING" : currentTrack ? "PAUSED" : "PICK A RECORD"}</small>
        <h2 title={shownTrack?.name}>{shownTrack?.name ?? "挑一张唱片吧"}</h2>
        <p>{shownTrack?.artist ?? `${playlist.name} · ${playableCount} 首能放`}</p>
      </div>

      <div className="deck-progress">
        <span>{formatClock(position)}</span>
        <input
          type="range" min={0} max={Math.max(1, duration)} step={0.5} value={Math.min(position, Math.max(1, duration))}
          disabled={!currentTrack || !duration}
          style={{ "--progress": `${progress * 100}%` } as React.CSSProperties}
          aria-label="播放进度"
          onChange={(event) => setDragging(Number(event.target.value))}
          onPointerUp={commitSeek} onKeyUp={commitSeek} onBlur={commitSeek}
        />
        <span>{formatClock(duration)}</span>
      </div>

      <div className="deck-controls">
        <button type="button" onClick={() => onSkip(-1)} aria-label="上一首"><Icon name="prev" /></button>
        <button type="button" className="deck-play" onClick={onToggle} aria-label={isPlaying ? "暂停" : "播放"}><Icon name={isPlaying ? "pause" : "play"} /></button>
        <button type="button" onClick={() => onSkip(1)} aria-label="下一首"><Icon name="next" /></button>
        <label className="deck-volume">
          <Icon name="volume" />
          <input type="range" min="0" max="1" step="0.05" value={volume} style={{ "--progress": `${volume * 100}%` } as React.CSSProperties} aria-label="音量" onChange={(event) => onVolume(Number(event.target.value))} />
        </label>
      </div>
    </div>

    <div className="deck-crate">
      <header className="crate-head">
        <div><small>RECORD SHELF</small><h3>{playlist.name}</h3></div>
        <div className="crate-filter" role="tablist" aria-label="唱片架筛选">
          <button type="button" role="tab" aria-selected={filter === "playable"} className={filter === "playable" ? "active" : ""} onClick={() => setFilter("playable")}>能放的 <i>{playableCount}</i></button>
          <button type="button" role="tab" aria-selected={filter === "all"} className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>全部 <i>{playlist.tracks.length}</i></button>
        </div>
      </header>
      <ol className="crate-list" ref={listRef} aria-label={`${playlist.name}，${shown.length} 首`}>
        {shown.map((track) => {
          const index = playlist.tracks.indexOf(track);
          const current = currentTrack?.id === track.id;
          const loading = loadingTrackId === track.id;
          const playable = canPlayTrack(track);
          return <li key={track.id}>
            <button
              type="button"
              className={classes("crate-row", (current || loading) && "current", current && isPlaying && "playing", loading && "loading", !playable && "unavailable")}
              onClick={() => (current && playable ? onToggle() : onPlay(track))}
              aria-label={playable ? `${current && isPlaying ? "暂停" : "播放"} ${track.name}，${track.artist}` : `${track.name}，当前受网易云版权或会员限制`}
            >
              <span className="crate-index">{loading ? <span className="crate-spinner" aria-label="正在取唱片" /> : current && isPlaying ? <span className="crate-eq" aria-hidden="true"><i /><i /><i /></span> : String(index + 1).padStart(2, "0")}</span>
              <span className="crate-cover">{track.cover ? <img src={track.cover} alt="" loading="lazy" /> : null}</span>
              <span className="crate-text"><b>{track.name}</b><small>{track.artist}</small></span>
              <span className="crate-meta">{!playable ? <em>暂不可播</em> : track.duration ? formatClock(track.duration / 1000) : ""}</span>
            </button>
          </li>;
        })}
      </ol>
    </div>
  </section>;
}
