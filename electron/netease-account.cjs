const fs = require("node:fs");

const PAGE_SIZE = 50;
const LOGIN_EXPIRY_MS = 5 * 60_000;
// 播放地址网易云大约 20 分钟后失效：缓存 12 分钟，点播放时多半不用再等一次网络
const STREAM_TTL_MS = 12 * 60_000;
const MISS_TTL_MS = 60_000;
const LIST_TTL_MS = 10 * 60_000;
const DETAIL_BATCH = 500;
const DETAIL_PARALLEL = 3;
const PREFETCH_BATCH = 50;

function httpsUrl(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return "";
    url.protocol = "https:";
    return url.href;
  } catch {
    return "";
  }
}

function songId(value) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error("歌曲或歌单编号无效");
  return value;
}

function mapTrack(song) {
  return {
    id: songId(song.id), name: song.name,
    artist: (song.ar ?? song.artists ?? []).map(({ name }) => name).join(" / ") || "未知歌手",
    duration: song.dt ?? song.duration ?? 0, cover: httpsUrl((song.al ?? song.album)?.picUrl),
    playbackUrl: null, playbackCode: null, playbackFee: song.fee ?? null, neteaseAccount: true,
  };
}

function createNeteaseAccount({ credentialFile, safeStorage, loadApi = () => require("NeteaseCloudMusicApi") }) {
  let cookie = "";
  let account = null;
  let qr = null;
  let revision = 0;
  /** 歌曲编号 → { url, at, ttl }：url 为 null 表示这首暂时放不了（只记 1 分钟，之后再点会重新问） */
  const streams = new Map();
  /** 歌曲编号 → 正在问的那一批请求：同一首歌同时只问一次（预取和点播放撞在一起时，点播放直接等预取） */
  const pending = new Map();
  /** 歌单编号 → { at, playlist }：取过的歌单 */
  const listCache = new Map();
  function resetStreams() {
    streams.clear();
    pending.clear();
    listCache.clear();
  }
  try {
    if (safeStorage.isEncryptionAvailable()) cookie = safeStorage.decryptString(fs.readFileSync(credentialFile));
  } catch {
    // A missing or unreadable credential is treated as signed out.
  }

  async function request(method, options = {}) {
    try {
      const response = await loadApi()[method](options);
      if (response?.body) return response;
    } catch (response) {
      if (response?.body && typeof response.body === "object") return response;
    }
    throw new Error("暂时无法连接网易云音乐，请稍后重试");
  }

  async function success(method, options) {
    const { body } = await request(method, options);
    if (body.code === 301) throw new Error("网易云登录已失效，请重新扫码");
    if (body.code !== 200) throw new Error("网易云未能完成请求，请稍后重试");
    return body;
  }

  function playableUrl(source) {
    return source?.code === 200 && !source.freeTrialInfo ? httpsUrl(source.url) || null : null;
  }

  function cachedStream(id) {
    const hit = streams.get(id);
    return hit && Date.now() - hit.at < hit.ttl ? hit : null;
  }

  /** 一次问一批歌的播放地址，放进缓存；网易云给了过期时间（expi，秒）就按它提前 1 分钟过期 */
  function fillStreams(ids) {
    const current = revision;
    const job = (async () => {
      const { data } = await success("song_url", { id: ids.length === 1 ? ids[0] : ids.join(","), br: 128000, cookie, timestamp: Date.now() });
      if (current !== revision) throw new Error("网易云账号已切换，请重新播放");
      const at = Date.now();
      const byId = new Map((data ?? []).map((item) => [Number(item.id), item]));
      for (const id of ids) {
        const source = byId.get(id);
        const url = playableUrl(source);
        const expires = Number(source?.expi) > 0 ? Number(source.expi) * 1000 - 60_000 : STREAM_TTL_MS;
        streams.set(id, { url, at, ttl: url ? Math.max(60_000, Math.min(STREAM_TTL_MS, expires)) : MISS_TTL_MS });
      }
    })();
    const settled = job.finally(() => {
      for (const id of ids) if (pending.get(id) === settled) pending.delete(id);
    });
    for (const id of ids) pending.set(id, settled);
    return settled;
  }

  function saveCredential(value) {
    if (safeStorage.isEncryptionAvailable()) {
      fs.writeFileSync(credentialFile, safeStorage.encryptString(value));
    }
    cookie = value;
  }

  async function getAccount() {
    if (!cookie) return null;
    if (account) return account;
    const current = revision;
    const { body } = await request("login_status", { cookie, timestamp: Date.now() });
    if (current !== revision) return null;
    const data = body.data ?? body;
    if (data.code === 301) return null;
    if (data.code !== 200) throw new Error("暂时无法读取网易云登录状态");
    const id = Number(data.profile?.userId ?? data.account?.id);
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    account = { id, nickname: data.profile?.nickname || "网易云用户" };
    return account;
  }

  async function requireAccount() {
    const user = await getAccount();
    if (!user) throw new Error("请先连接网易云音乐");
    return user;
  }

  return {
    async status() {
      const user = await getAccount();
      return user && { nickname: user.nickname };
    },
    async beginLogin() {
      const pending = { revision: ++revision, startedAt: Date.now(), key: "" };
      qr = pending;
      const timestamp = Date.now();
      const key = (await success("login_qr_key", { timestamp })).data?.unikey;
      if (typeof key !== "string" || !key) throw new Error("网易云未返回登录二维码");
      const image = (await success("login_qr_create", { key, qrimg: true, timestamp })).data?.qrimg;
      if (qr !== pending || typeof image !== "string" || !image.startsWith("data:image/png;base64,")) {
        throw new Error("无法创建网易云登录二维码，请重试");
      }
      pending.key = key;
      return image;
    },
    async checkLogin() {
      const pending = qr;
      if (!pending?.key || Date.now() - pending.startedAt > LOGIN_EXPIRY_MS) return { code: 800 };
      const { body, cookie: responseCookies } = await request("login_qr_check", { key: pending.key, timestamp: Date.now() });
      if (qr !== pending || revision !== pending.revision) return { code: 800 };
      const code = Number(body.code);
      if (code === 800) qr = null;
      if (code === 800 || code === 801 || code === 802) return { code };
      if (code !== 803) throw new Error("网易云扫码状态异常，请重试");
      const headers = Array.isArray(responseCookies) ? responseCookies.map((item) => item.split(";")[0]).join("; ") : "";
      const hasSession = (value) => typeof value === "string" && /(?:^|;\s*)MUSIC_U=[^;\s]+/.test(value);
      const value = hasSession(headers) ? headers : body.cookie;
      if (!hasSession(value)) throw new Error("网易云未返回登录凭证，请重新扫码");
      saveCredential(value);
      resetStreams();
      qr = null;
      account = null;
      const user = await requireAccount();
      return { code, nickname: user.nickname };
    },
    logout() {
      revision += 1;
      resetStreams();
      qr = null;
      fs.rmSync(credentialFile, { force: true });
      cookie = "";
      account = null;
    },
    async playlists() {
      const user = await requireAccount();
      const current = revision;
      const lists = new Map();
      let offset = 0;
      while (true) {
        const page = await success("user_playlist", { uid: user.id, cookie, limit: PAGE_SIZE, offset });
        if (current !== revision) throw new Error("网易云账号已切换，请重新加载");
        const entries = page.playlist ?? [];
        const previousSize = lists.size;
        for (const entry of entries) {
          lists.set(entry.id, { id: songId(entry.id), name: entry.name, trackCount: entry.trackCount ?? 0, cover: httpsUrl(entry.coverImgUrl) });
        }
        if (page.more === false || !entries.length || lists.size === previousSize) break;
        if (page.more == null && entries.length < PAGE_SIZE) break;
        offset += entries.length;
      }
      return [...lists.values()];
    },
    /** 一个歌单的全部歌曲。歌单详情里自带的歌直接用；剩下的每批 500 首、同时问 3 批；取到的歌单记 10 分钟，切回来不用再等 */
    async tracks(id, fresh = false) {
      const value = songId(id);
      await requireAccount();
      const cached = listCache.get(value);
      if (!fresh && cached && Date.now() - cached.at < LIST_TTL_MS) return cached.playlist;
      const current = revision;
      const { playlist } = await success("playlist_detail", { id: value, cookie, timestamp: Date.now() });
      if (!playlist) throw new Error("没有找到这个网易云歌单");
      const ids = [...new Set((playlist.trackIds ?? playlist.tracks ?? []).map(({ id }) => songId(id)))];
      const known = new Map((playlist.tracks ?? []).filter((song) => song?.id && song.name).map((song) => [songId(song.id), song]));
      const missing = ids.filter((one) => !known.has(one));
      const batches = [];
      for (let offset = 0; offset < missing.length; offset += DETAIL_BATCH) batches.push(missing.slice(offset, offset + DETAIL_BATCH));
      let next = 0;
      const worker = async () => {
        while (next < batches.length) {
          const batch = batches[next++];
          const { songs } = await success("song_detail", { ids: batch.join(","), cookie });
          if (current !== revision) throw new Error("网易云账号已切换，请重新加载");
          for (const song of songs ?? []) known.set(songId(song.id), song);
        }
      };
      await Promise.all(Array.from({ length: Math.min(DETAIL_PARALLEL, batches.length) }, worker));
      if (current !== revision) throw new Error("网易云账号已切换，请重新加载");
      const tracks = ids.flatMap((one) => known.has(one) ? [mapTrack(known.get(one))] : []);
      const result = { id: String(value), name: playlist.name, trackCount: tracks.length, tracks };
      listCache.set(value, { at: Date.now(), playlist: result });
      return result;
    },    async search(query, page) {
      const keywords = typeof query === "string" ? query.trim() : "";
      if (!keywords || keywords.length > 100) throw new Error("请输入 1 至 100 个字符的歌名或歌手");
      if (!Number.isSafeInteger(page) || page < 0 || page > 999) throw new Error("搜索页码无效");
      await requireAccount();
      const current = revision;
      const offset = PAGE_SIZE * page;
      const { result } = await success("cloudsearch", { keywords, type: 1, limit: PAGE_SIZE, offset, cookie });
      if (current !== revision) throw new Error("网易云账号已切换，请重新加载");
      const tracks = [...new Map((result?.songs ?? []).map((song) => [song.id, mapTrack(song)])).values()];
      return {
        playlist: { id: `search:${keywords}:${page}`, name: `搜索：${keywords}`, trackCount: tracks.length, tracks },
        more: offset + (result?.songs?.length ?? 0) < (result?.songCount ?? 0) && tracks.length > 0,
      };
    },
    async track(id) {
      const value = songId(id);
      const current = revision;
      const { songs } = await success("song_detail", { ids: String(value), cookie });
      if (current !== revision) throw new Error("网易云账号已切换，请重试");
      const song = songs?.find((item) => item.id === value);
      return song ? mapTrack(song) : null;
    },
    /** 一首歌的播放地址：缓存里有就直接给；fresh=true（地址过期、播放出错时）跳过缓存重新问 */
    async stream(id, fresh = false) {
      const value = songId(id);
      if (!fresh) {
        const inFlight = pending.get(value);
        if (inFlight) await inFlight.catch(() => undefined);
        const hit = cachedStream(value);
        if (hit) return hit.url;
      }
      await fillStreams([value]);
      return streams.get(value)?.url ?? null;
    },
    /** 提前把一批歌的播放地址取好（打开歌单、放下一首之前），点播放时就不用等网络 */
    async prefetch(ids) {
      if (!Array.isArray(ids)) return 0;
      const wanted = [...new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0))].filter((id) => !cachedStream(id) && !pending.has(id)).slice(0, PREFETCH_BATCH);
      // 没登录也能取（和 stream 一样，只是拿不到会员歌）：TA 放的歌在我这边也能先取好
      if (!wanted.length) return 0;
      await fillStreams(wanted);
      return wanted.length;
    },
  };
}

module.exports = { createNeteaseAccount };
