// The slider still reads 0–100%, but its loudest point is much quieter than the raw audio.
export const MUSIC_MAX_VOLUME = .35;
export const BACKGROUND_MUSIC_VOLUME = .06;
export const POMODORO_CHIME_VOLUME = .14;
export const DEFAULT_MUSIC_LEVEL = .7;

export function toPlaybackVolume(level: number) {
  return Math.min(1, Math.max(0, level)) * MUSIC_MAX_VOLUME;
}

export function parseSavedLevel(saved: string | null) {
  const level = saved === null || saved.trim() === "" ? NaN : Number(saved);
  return Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : DEFAULT_MUSIC_LEVEL;
}
