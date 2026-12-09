const fs = require("node:fs");

const PAGE_SIZE = 50;
const LOGIN_EXPIRY_MS = 5 * 60_000;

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
      qr = null;
      account = null;
      const user = await requireAccount();
      return { code, nickname: user.nickname };
    },
    logout() {
      revision += 1;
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
          lists.set(entry.id, { id: songId(entry.id), name: entry.name, trackCount: entry.trackCount ?? 0 });
        }
        if (page.more === false || !entries.length || lists.size === previousSize) break;
        if (page.more == null && entries.length < PAGE_SIZE) break;
        offset += entries.length;
      }
      return [...lists.values()];
    },
    async tracks(id) {
      const value = songId(id);
      await requireAccount();
      const current = revision;
      const { playlist } = await success("playlist_detail", { id: value, cookie, timestamp: Date.now() });
      if (!playlist) throw new Error("没有找到这个网易云歌单");
      const ids = [...new Set((playlist.trackIds ?? playlist.tracks ?? []).map(({ id }) => songId(id)))];
      const tracks = [];
      for (let offset = 0; offset < ids.length; offset += 100) {
        if (current !== revision) throw new Error("网易云账号已切换，请重新加载");
        const page = ids.slice(offset, offset + 100);
        const { songs } = await success("song_detail", { ids: page.join(","), cookie });
        const byId = new Map((songs ?? []).map((song) => [song.id, song]));
        tracks.push(...page.flatMap((id) => byId.has(id) ? [mapTrack(byId.get(id))] : []));
      }
      if (current !== revision) throw new Error("网易云账号已切换，请重新加载");
      return { id: String(value), name: playlist.name, trackCount: tracks.length, tracks };
    },
    async search(query, page) {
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
    async stream(id) {
      const value = songId(id);
      const current = revision;
      const { data } = await success("song_url", { id: value, br: 128000, cookie, timestamp: Date.now() });
      if (current !== revision) throw new Error("网易云账号已切换，请重新播放");
      const source = data?.find((item) => Number(item.id) === value);
      return source?.code === 200 && !source.freeTrialInfo ? httpsUrl(source.url) || null : null;
    },
  };
}

module.exports = { createNeteaseAccount };
