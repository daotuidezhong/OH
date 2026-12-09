export const PLAYLIST_ID = "17961012548";

export type PlaylistTrack = { id: number; name: string; artist: string; duration: number; cover: string; playbackUrl: string | null; playbackCode: number | null; playbackFee: number | null; neteaseAccount?: true };
export type Playlist = { id: string; name: string; trackCount: number; tracks: PlaylistTrack[] };

export type NeteasePlaylist = { id: number; name: string; trackCount: number };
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
