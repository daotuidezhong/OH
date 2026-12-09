"use client";

import { useEffect, useState, type RefObject } from "react";
import { coverAt } from "./VinylDeck";
import type { PlaylistTrack } from "./music";

type Props = {
  track: PlaylistTrack;
  isPlaying: boolean;
  loading: boolean;
  audioRef: RefObject<HTMLAudioElement | null>;
  onToggle: () => void;
  onSkip: (offset: number) => void;
  onOpen: () => void;
  onStop: () => void;
};

/**
 * 主界面左上角的“正在播放”小牌子：从自习室或唱片机出来以后，歌还在放，
 * 这里能看到是哪首、能暂停/切歌，点唱片或歌名回到唱片机，× 把唱片收起来。
 */
export default function NowPlaying({ track, isPlaying, loading, audioRef, onToggle, onSkip, onOpen, onStop }: Props) {
  const progress = useProgress(audioRef, track.id);
  return <div className={`now-playing${isPlaying ? " is-playing" : ""}`} role="region" aria-label="正在播放">
    <button type="button" className="now-playing-open" onClick={onOpen} title="打开黑胶唱片机">
      <span className="now-playing-disc" aria-hidden="true">
        <span className="now-playing-label">{track.cover ? <img src={coverAt(track.cover, 96)} alt="" /> : null}</span>
      </span>
      <span className="now-playing-text">
        <small>{loading ? "正在取唱片…" : isPlaying ? "正在播放" : "已暂停"}</small>
        <b>{track.name}</b>
        <em>{track.artist}</em>
      </span>
    </button>
    <span className="now-playing-controls">
      <button type="button" onClick={() => onSkip(-1)} aria-label="上一首" title="上一首"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3h2v10H3zM13 3v10L6 8z" /></svg></button>
      <button type="button" className="now-playing-toggle" onClick={onToggle} aria-label={isPlaying ? "暂停" : "播放"} title={isPlaying ? "暂停" : "播放"}>
        <svg viewBox="0 0 16 16" aria-hidden="true">{isPlaying ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 2.5v11L13.5 8z" />}</svg>
      </button>
      <button type="button" onClick={() => onSkip(1)} aria-label="下一首" title="下一首"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 3h2v10h-2zM3 3v10l7-5z" /></svg></button>
    </span>
    <button type="button" className="now-playing-stop" onClick={onStop} aria-label="停止播放并收起" title="停止播放">×</button>
    <i className="now-playing-progress" aria-hidden="true"><i style={{ width: `${progress * 100}%` }} /></i>
  </div>;
}

/** 进度条：只跟着这块小牌子自己刷新，不带着整个页面重画 */
function useProgress(audioRef: RefObject<HTMLAudioElement | null>, trackId: number) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const update = () => setProgress(audio.duration > 0 ? Math.min(1, audio.currentTime / audio.duration) : 0);
    update();
    audio.addEventListener("timeupdate", update);
    audio.addEventListener("durationchange", update);
    audio.addEventListener("emptied", update);
    return () => {
      audio.removeEventListener("timeupdate", update);
      audio.removeEventListener("durationchange", update);
      audio.removeEventListener("emptied", update);
    };
  }, [audioRef, trackId]);
  return progress;
}
