const fs = require("node:fs");
const path = require("node:path");

const PLAYLIST_ID = "17961012548";
const headers = { Referer: "https://music.163.com/", "User-Agent": "Mozilla/5.0" };

function readBundledPlaylist(root) {
  return JSON.parse(fs.readFileSync(path.join(root, "music", `playlist-${PLAYLIST_ID}.json`), "utf8"));
}

// 默认唱片不再带本地音频：每首歌都标成“走网易云取地址”，点播放时由 netease-account 的 stream() 去取（登录了用账号，没登录按游客）
function withPlayback(track) {
  return { ...track, playbackUrl: null, playbackCode: null, playbackFee: null, neteaseAccount: true };
}

async function loadDesktopPlaylist(root, fetchImpl) {
  const bundled = readBundledPlaylist(root);
  try {
    const playlistResponse = await fetchImpl(`https://music.163.com/api/v6/playlist/detail?id=${PLAYLIST_ID}`, { headers });
    if (!playlistResponse.ok) throw new Error("playlist request failed");
    const playlistData = await playlistResponse.json();
    const trackIds = playlistData.playlist?.trackIds?.map((track) => track.id) ?? [];
    if (!trackIds.length) throw new Error("playlist is empty");

    const songBatches = await Promise.all(Array.from({ length: Math.ceil(trackIds.length / 100) }, async (_, batch) => {
      const ids = trackIds.slice(batch * 100, batch * 100 + 100);
      const response = await fetchImpl(`https://music.163.com/api/song/detail?ids=[${ids.join(",")}]`, { headers });
      if (!response.ok) throw new Error("song request failed");
      return (await response.json()).songs ?? [];
    }));
    const songs = new Map(songBatches.flat().map((song) => [song.id, song]));
    const tracks = trackIds.flatMap((id) => {
      const song = songs.get(id);
      return song ? [withPlayback({
        id: song.id,
        name: song.name,
        artist: song.artists?.map((artist) => artist.name).join(" / ") || "未知歌手",
        duration: song.duration ?? 0,
        cover: song.album?.picUrl ?? "",
      })] : [];
    });
    if (!tracks.length) throw new Error("song details are empty");
    return { id: PLAYLIST_ID, name: playlistData.playlist.name ?? bundled.name, trackCount: tracks.length, tracks };
  } catch {
    return { ...bundled, tracks: bundled.tracks.map((track) => withPlayback(track)) };
  }
}

module.exports = { PLAYLIST_ID, loadDesktopPlaylist, ...require("./netease-account.cjs") };
