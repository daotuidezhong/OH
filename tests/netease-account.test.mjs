import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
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
      return body({ more: offset === 0, playlist: entries.map((id) => ({ id, name: `List ${id}` })) });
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
  assert.equal((await client.playlists()).length, 52);
  assert.deepEqual(playlistCalls, [0, 50]);
  const playlist = await client.tracks(1);
  assert.deepEqual(trackCalls, [100, 3]);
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
