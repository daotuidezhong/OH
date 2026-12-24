export const PLAYLIST_ID = "17961012548";

export type PlaylistTrack = { id: number; name: string; artist: string; duration: number; cover: string; playbackUrl: string | null; playbackCode: number | null; playbackFee: number | null; neteaseAccount?: true };
export type Playlist = { id: string; name: string; trackCount: number; tracks: PlaylistTrack[] };

export type NeteasePlaylist = { id: number; name: string; trackCount: number; cover?: string };
export type NeteaseAccount = {
  status(): Promise<{ nickname: string } | null>;
  beginLogin(): Promise<string>;
  checkLogin(): Promise<{ code: 800 | 801 | 802 } | { code: 803; nickname: string }>;
  logout(): Promise<void>;
  playlists(): Promise<NeteasePlaylist[]>;
  tracks(id: number, fresh?: boolean): Promise<Playlist>;
  search(query: string, page: number): Promise<{ playlist: Playlist; more: boolean }>;
  track(id: number): Promise<PlaylistTrack | null>;
  stream(id: number, fresh?: boolean): Promise<string | null>;
  prefetch(ids: number[]): Promise<number>;
};

export function canPlayTrack(track: PlaylistTrack) {
  return Boolean(track.playbackUrl || track.neteaseAccount);
}

/** 网页版用：网易云给的地址统一换成 https。桌面版不再带本地音频，所有歌都走网易云账号取地址。 */
export function resolvePlaybackUrl(remoteUrl?: string | null) {
  return remoteUrl?.replace(/^http:/, "https:") ?? null;
}

export function isRemotePlaybackUrl(url: string | null) {
  return Boolean(url?.startsWith("https://"));
}

export async function fetchPlaylist(fetchImpl: typeof fetch = fetch) {
  const response = await fetchImpl(`/api/netease-playlist?refresh=${Date.now()}`, { cache: "no-store" });
  const data = await response.json() as Playlist & { error?: string };
  if (!response.ok) throw new Error(data.error || "歌单载入失败");
  return data;
}

/** 播放方式：顺序（放完整张就停）、列表循环、单曲循环、随机 */
export type PlayMode = "order" | "loop" | "single" | "shuffle";
export const PLAY_MODES: readonly { mode: PlayMode; label: string }[] = [
  { mode: "order", label: "顺序播放" },
  { mode: "loop", label: "列表循环" },
  { mode: "single", label: "单曲循环" },
  { mode: "shuffle", label: "随机播放" },
];
export function nextPlayMode(mode: PlayMode): PlayMode {
  const at = PLAY_MODES.findIndex((item) => item.mode === mode);
  return PLAY_MODES[(at + 1) % PLAY_MODES.length].mode;
}
export function isPlayMode(value: unknown): value is PlayMode {
  return PLAY_MODES.some((item) => item.mode === value);
}

/**
 * 下一首放第几首（在能放的歌里的位置）；null 表示不放了。
 * ended：这首自己放完了（单曲循环重放这首、顺序播放到最后一首就停）；否则是点了上一首/下一首，总能换到一首。
 * 随机时随便挑一首别的（random 返回 0~1）。
 */
export function pickNextIndex(mode: PlayMode, count: number, current: number, offset: number, ended: boolean, random: () => number = Math.random): number | null {
  if (count <= 0) return null;
  if (current < 0) return offset > 0 || mode === "shuffle" ? (mode === "shuffle" ? Math.floor(random() * count) : 0) : count - 1;
  if (ended && mode === "single") return current;
  if (mode === "shuffle") {
    if (count === 1) return current;
    const pick = Math.floor(random() * (count - 1));
    return pick >= current ? pick + 1 : pick;
  }
  const next = current + offset;
  if (ended && mode === "order" && next >= count) return null;
  return (next + count) % count;
}
