import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const { createNeteaseAccount } = createRequire(import.meta.url)("../electron/netease-account.cjs");

test("NetEase keeps credentials local, loads all playlist pages, and resolves account tracks on demand", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "oh-netease-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const credentialFile = join(directory, "session.bin");
  const safeStorage = {
    isEncryptionAvailable: () => true,
    encryptString: () => Buffer.from("encrypted credential"),
    decryptString: () => "MUSIC_U=test-session",
  };
  const body = (data, code = 200) => ({ body: { code, ...data } });
  const song = (id) => ({ id, name: `Song ${id}`, dt: 180000, ar: [{ name: "Artist" }], al: { picUrl: "http://example.com/cover.png" } });
  const playlistCalls = [];
  const trackCalls = [];
  let checks = 0;
  const api = {
    login_qr_key: async () => body({ data: { unikey: "local-key" } }),
    login_qr_create: async ({ key }) => {
      assert.equal(key, "local-key");
      return body({ data: { qrimg: "data:image/png;base64,YWJj" } });
    },
    login_qr_check: async () => ++checks === 1 ? body({}, 802) : body({ cookie: "MUSIC_U=test-session" }, 803),
    login_status: async ({ cookie }) => {
      assert.equal(cookie, "MUSIC_U=test-session");
      return body({ data: { code: 200, account: { id: 42 }, profile: { userId: 42, nickname: "OH listener" } } });
    },
    user_playlist: async ({ uid, offset }) => {
      assert.equal(uid, 42);
      playlistCalls.push(offset);
      const entries = offset === 0 ? Array.from({ length: 50 }, (_, i) => i + 1) : [51, 52];
      return body({ more: offset === 0, playlist: entries.map((id) => ({ id, name: `List ${id}`, coverImgUrl: "http://example.com/list.jpg" })) });
    },
    playlist_detail: async () => body({ playlist: { name: "Personal", trackIds: Array.from({ length: 103 }, (_, i) => ({ id: i + 1 })) } }),
    song_detail: async ({ ids }) => {
      const values = ids.split(",").map(Number);
      trackCalls.push(values.length);
      return body({ songs: values.map(song).reverse() });
    },
    cloudsearch: async ({ keywords, offset }) => {
      assert.equal(keywords, "piano");
      assert.equal(offset, 50);
      return body({ result: { songs: [song(51)], songCount: 51 } });
    },
    song_url: async ({ id, cookie }) => {
      assert.equal(cookie, "MUSIC_U=test-session");
      return body({ data: [{ id, code: 200, url: "http://example.com/audio.mp3", freeTrialInfo: id === 2 ? { end: 30 } : null }] });
    },
  };
  const options = { credentialFile, safeStorage, loadApi: () => api };
  const client = createNeteaseAccount(options);
  assert.equal(await client.status(), null);
  assert.match(await client.beginLogin(), /^data:image\/png/);
  assert.deepEqual(await client.checkLogin(), { code: 802 });
  assert.deepEqual(await client.checkLogin(), { code: 803, nickname: "OH listener" });
  assert.equal(await readFile(credentialFile, "utf8"), "encrypted credential");
  assert.deepEqual(await createNeteaseAccount(options).status(), { nickname: "OH listener" });
  const lists = await client.playlists();
  assert.equal(lists.length, 52);
  assert.equal(lists[0].cover, "https://example.com/list.jpg");
  assert.deepEqual(playlistCalls, [0, 50]);
  const playlist = await client.tracks(1);
  assert.deepEqual(trackCalls, [103], "一批最多 500 首");
  assert.equal(playlist.tracks.length, 103);
  assert.deepEqual(playlist.tracks.slice(0, 2).map((track) => track.id), [1, 2]);
  assert.equal(playlist.tracks[0].playbackUrl, null);
  assert.equal(playlist.tracks[0].neteaseAccount, true);
  const results = await client.search(" piano ", 1);
  assert.equal(results.playlist.tracks[0].id, 51);
  assert.equal(results.more, false);
  assert.equal(await client.stream(1), "https://example.com/audio.mp3");
  assert.equal(await client.stream(2), null);
  client.logout();
  await assert.rejects(readFile(credentialFile), { code: "ENOENT" });
  assert.equal(await client.status(), null);
  await assert.rejects(client.playlists(), /请先连接网易云音乐/);
});

test("a study guest resolves the offered track ID without a login or the host's stream URL", async () => {
  const guest = createNeteaseAccount({
    credentialFile: "",
    safeStorage: { isEncryptionAvailable: () => false },
    loadApi: () => ({
      song_detail: async ({ ids, cookie }) => {
        assert.equal(cookie, "");
        return { body: { code: 200, songs: [{ id: Number(ids), name: "Guest track" }] } };
      },
      song_url: async ({ id, cookie }) => {
        assert.equal(cookie, "");
        const source = id === 42 ? { code: 200, url: "https://example.com/play" } : { code: 404, url: null };
        return { body: { code: 200, data: [{ id, ...source }] } };
      },
    }),
  });
  assert.equal(await guest.status(), null);
  const track = await guest.track(42);
  assert.equal(track.name, "Guest track");
  assert.equal(track.playbackUrl, null);
  assert.equal(await guest.stream(track.id), "https://example.com/play");
  assert.equal(await guest.stream(43), null);
  await assert.rejects(guest.playlists(), /请先连接网易云音乐/);
});

test("stream URLs are fetched in batches, shared while in flight, and an unplayable song is asked again later", async (t) => {
  const calls = [];
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const client = createNeteaseAccount({
    credentialFile: "",
    safeStorage: { isEncryptionAvailable: () => false },
    loadApi: () => ({
      song_url: async ({ id }) => {
        calls.push(String(id));
        await gate;
        const ids = String(id).split(",").map(Number);
        return { body: { code: 200, data: ids.map((one) => (one === 3 ? { id: one, code: 404, url: null } : { id: one, code: 200, url: `https://example.com/${one}.mp3`, expi: 1200 })) } };
      },
    }),
  });
  const batch = client.prefetch([1, 2, 3]);
  const clicked = client.stream(2);
  release();
  assert.equal(await batch, 3);
  assert.equal(await clicked, "https://example.com/2.mp3");
  assert.deepEqual(calls, ["1,2,3"], "点播放直接等那一批，不再单独问一次");
  assert.equal(await client.prefetch([1, 2]), 0, "已经取好的不再问");
  assert.equal(await client.stream(1), "https://example.com/1.mp3");
  assert.equal(await client.stream(3), null);
  assert.equal(calls.length, 1);
  assert.equal(await client.stream(1, true), "https://example.com/1.mp3");
  assert.deepEqual(calls.at(-1), "1", "播放出错时跳过缓存重新取");
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 61_000 });
  await client.stream(3);
  assert.deepEqual(calls.at(-1), "3", "放不了的歌一分钟后再点会重新问");
  await client.stream(2);
  assert.notEqual(calls.at(-1), "2", "能放的地址还在有效期内");
});

test("switching playlists is quick: details already in the playlist are reused, the rest load in parallel batches, and a list is remembered", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "oh-netease-lists-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const credentialFile = join(directory, "session.bin");
  await writeFile(credentialFile, "sealed");
  const calls = [];
  const song = (id) => ({ id, name: `Song ${id}`, ar: [{ name: "Artist" }], al: { picUrl: "" }, dt: 1000 });
  let detailCalls = 0;
  const client = createNeteaseAccount({
    credentialFile,
    safeStorage: { isEncryptionAvailable: () => true, decryptString: () => "MUSIC_U=x" },
    loadApi: () => ({
      login_status: async () => ({ body: { code: 200, data: { code: 200, account: { id: 1 }, profile: { userId: 1, nickname: "n" } } } }),
      playlist_detail: async () => {
        detailCalls += 1;
        // 前 100 首详情随歌单一起回来，其余 1100 首只有编号
        return { body: { code: 200, playlist: { name: "Big", trackIds: Array.from({ length: 1200 }, (_, i) => ({ id: i + 1 })), tracks: Array.from({ length: 100 }, (_, i) => song(i + 1)) } } };
      },
      song_detail: async ({ ids }) => {
        const values = ids.split(",").map(Number);
        calls.push(values.length);
        await new Promise((resolve) => setTimeout(resolve, 20));
        return { body: { code: 200, songs: values.map(song) } };
      },
    }),
  });
  const started = Date.now();
  const list = await client.tracks(7);
  assert.equal(list.tracks.length, 1200);
  assert.deepEqual(list.tracks.slice(0, 3).map((track) => track.id), [1, 2, 3]);
  assert.equal(list.tracks[1199].id, 1200, "顺序不乱");
  assert.deepEqual(calls.sort((a, b) => b - a), [500, 500, 100], "只问缺的 1100 首，每批 500");
  assert.ok(Date.now() - started < 55, "三批同时问");
  await client.tracks(7);
  assert.equal(detailCalls, 1, "切回来直接用记住的");
  await client.tracks(7, true);
  assert.equal(detailCalls, 2, "刷新时重新取");
});
