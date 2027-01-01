import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";
import { readPicks, seasoningItems } from "../app/game/pantry.ts";
import { readCook, readDish, readSpot } from "../app/study/diary.ts";
import { readListen } from "../app/study/listen.ts";

// 电视顶上的水晶球：入口、和球里小屋互相传的消息、歌单和自习室一致
const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const require = createRequire(import.meta.url);
const source = ts.transpileModule(read("../app/game/SnowGlobe.tsx"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const compiled = { exports: {} };
const music = { canPlayTrack: (item) => Boolean(item.playbackUrl || item.neteaseAccount) };
new Function("require", "module", "exports", source)((name) => (name === "./music" ? music : name === "../study/diary" ? { readSpot, readCook, readDish } : name === "./pantry" ? { readPicks, seasoningItems } : name === "../study/listen" ? { readListen } : name.startsWith(".") ? {} : require(name)), compiled, compiled.exports);
const { readGlobeMessage, globeLists, globeListId, globeTracks, togetherList } = compiled.exports;

const track = (id, extra = {}) => ({ id, name: `歌 ${id}`, artist: "歌手", duration: 1000, cover: "http://p1.music.126.net/a.jpg", playbackUrl: null, playbackCode: null, playbackFee: null, neteaseAccount: true, ...extra });
const defaults = { id: "17961012548", name: "Deep Focus Mode", trackCount: 1, tracks: [track(1)] };

test("the crystal ball on the TV opens the globe on press, tap and Enter", () => {
  const line = read("../app/page.tsx").split("\n").find((text) => text.includes("snowglobe-hotspot"));
  assert.match(line, /onPointerDown=\{\(event\) => \{ event\.stopPropagation\(\); openSnowGlobe\(event\); \}\}/);
  assert.match(line, /isDeferredActivation\(event\)\) openSnowGlobe\(event\)/);
  assert.match(line, /aria-label="走进电视上的水晶球"/);
});

test("only well-formed messages from the globe are accepted", () => {
  assert.deepEqual(readGlobeMessage({ ohGlobe: 1, t: "play", list: "12", id: 7 }), { ohGlobe: 1, t: "play", list: "12", id: 7 });
  assert.equal(readGlobeMessage({ ohGlobe: 1, t: "search", q: "小城夏天", page: 0 }).q, "小城夏天");
  assert.equal(readGlobeMessage({ ohGlobe: 1, t: "here", at: { x: 10, z: 20, y: 30, p: 0, s: 0, b: 0 } }).at.x, 10);
  assert.deepEqual(readGlobeMessage({ ohGlobe: 1, t: "here", at: { x: 10, z: 20, y: 30, p: 0, s: 0, b: 0, c: [1, 500, 0, 90, 4, 300, 7, 60, 12] } }).at.c, [1, 500, 0, 90, 4, 300, 7, 60, 12]);
  assert.equal(readGlobeMessage({ ohGlobe: 1, t: "here", at: null }).at, null);
  assert.equal(readGlobeMessage({ ohGlobe: 1, t: "here", at: { x: "10" } }), null);
  assert.equal(readGlobeMessage({ ohGlobe: 1, t: "tune", a: "swap", i: 2, p: 0 }).i, 2);
  assert.equal(readGlobeMessage({ ohGlobe: 1, t: "tune", a: "swap", i: "2", p: 0 }), null);
  assert.deepEqual(readGlobeMessage({ ohGlobe: 1, t: "volume", v: .4, done: false }), { ohGlobe: 1, t: "volume", v: .4, done: false });
  assert.deepEqual(readGlobeMessage({ ohGlobe: 1, t: "write", text: "今天下雪了", done: true }), { ohGlobe: 1, t: "write", text: "今天下雪了", done: true });
  assert.equal(readGlobeMessage({ ohGlobe: 1, t: "cook", s: "2;01a;8c;" }).s, "2;01a;8c;");
  assert.deepEqual(readGlobeMessage({ ohGlobe: 1, t: "take", items: { tomato: 2, egg: 3 } }).items, { tomato: 2, egg: 3 });
  for (const items of [null, {}, { gold: 1 }, { tomato: 3 }, { egg: 4 }, { tomato: -1 }, { tomato: 1, potato: 1, pepper: 1, garlic: 1, tofu: 1 }]) assert.equal(readGlobeMessage({ ohGlobe: 1, t: "put", items }), null);
  assert.equal(readGlobeMessage({ ohGlobe: 1, t: "cook", s: "2;01a;8" }), null);
  for (const bad of [null, "play", { t: "close" }, { ohGlobe: 1, t: "logout" }, { ohGlobe: 1, t: "play", list: "12", id: "7" }, { ohGlobe: 1, t: "play", id: 7 },
    { ohGlobe: 1, t: "tracks", id: 3 }, { ohGlobe: 1, t: "gain", v: NaN }, { ohGlobe: 1, t: "volume", v: "0.5", done: true }, { ohGlobe: 1, t: "search", q: "  ", page: 0 }, { ohGlobe: 1, t: "search", q: "a", page: -1 },
    { ohGlobe: 1, t: "write", text: 5, done: true }, { ohGlobe: 1, t: "write", text: "长".repeat(2001), done: false }, { ohGlobe: 1, t: "erase" }, { ohGlobe: 1, t: "ink", s: "AAAAA", done: false }, { ohGlobe: 1, t: "ink", s: 5, done: true }, { ohGlobe: 1, t: "read", ids: [5] }, { ohGlobe: 1, t: "read" }]) assert.equal(readGlobeMessage(bad), null);
});

test("the globe lists the default record and every account playlist, like the study room", () => {
  const lists = globeLists(defaults, [{ id: 17961012548, name: "我收藏的同一张", trackCount: 9 }, { id: 5, name: "法语老歌", trackCount: 1200, cover: "https://p1.music.126.net/c.jpg" }]);
  assert.deepEqual(lists.map(({ id, name, count }) => [id, name, count]), [["default", "默认唱片", 1], ["17961012548", "我收藏的同一张", 9], ["5", "法语老歌", 1200]]);
  assert.deepEqual(globeLists(null, []), []);
  assert.equal(globeListId(defaults, defaults), "default");
  assert.equal(globeListId({ ...defaults, id: "5" }, defaults), "5");
  assert.equal(globeListId({ ...defaults, id: "search:雪:0" }, defaults), "search");
  assert.equal(globeListId(null, defaults), "");
});

test("a song the other person put on gets its own record, so I can stop it too", () => {
  assert.equal(togetherList(defaults, track(1)), null);
  assert.equal(togetherList(defaults, null), null);
  assert.deepEqual(togetherList(defaults, track(9)), { id: "now:9", name: "和 TA 一起听", count: 1, cover: "https://p1.music.126.net/a.jpg" });
});

test("covers go out over https and unplayable songs are marked", () => {
  assert.deepEqual(globeTracks([track(1), track(2, { neteaseAccount: undefined, cover: undefined })]).map(({ ok, cover }) => [ok, cover]), [[true, "https://p1.music.126.net/a.jpg"], [false, ""]]);
});

test("the globe never talks to NetEase itself, and the packed page ships with the app", () => {
  const globe = read("../snowglobe/src/pick.js");
  assert.doesNotMatch(globe, /gameUpdater|MUSIC_U|music\.163\.com/);
  assert.match(globe, /e\.source===parent&&e\.origin===location\.origin/);
  const page = read("../public/snowglobe/index.html");
  assert.match(page, /^<!doctype html>/i);
  assert.ok(page.length > 1_000_000, "整页打包好，离线也能打开");
  assert.doesNotMatch(page, /\/\*(?:VENDOR|PHOTOS|MAIL|SIT|PICK|VOL|FIRE|FIRESND|CLOTH|DIARY|MAGIC)\*\/|<!--MAIL-->/, "没有漏掉的占位");
});

test("finished dishes, thrown food and spent seasoning travel between the two pages", () => {
  const recipe = "2;00aaa1;8c9g;8c9g;elef|g000201pk01z";
  for (const good of ["1;01;8c;~0", "1;01aa;;;;~012345ep", "1;01aa;8c;~1e|g000201p"]) assert.equal(readCook(good), good);
  for (const bad of ["1;01;~", "1;01;~6", "1;01;~0~1", "1;01;~012345epe"]) assert.equal(readCook(bad), null);
  assert.deepEqual(readDish({ v: 3, l: "2:0,4:1", s: recipe }), { v: 3, l: "2:0,4:1", s: recipe });
  assert.deepEqual(readDish({ v: 0, l: "", s: "" }), { v: 0, l: "", s: "" });
  for (const l of ["2:5", "1:8:99", "1:0,2:1,3:2,4:3,5:5,6:6,7:7,8:8:3"]) assert.deepEqual(readDish({ v: 1, l, s: "" }), { v: 1, l, s: "" });
  for (const bad of [{ v: -1, l: "", s: "" }, { v: 1, l: "2:9", s: "" }, { v: 1, l: "2:5:", s: "" }, { v: 1, l: "2:5:100", s: "" }, { v: 1, l: "2:0,", s: "" }, { v: 1, l: Array(10).fill("1:0").join(), s: "" }, { v: 1, l: "", s: "<b>" }, null]) assert.equal(readDish(bad), null);
  const say = (message) => readGlobeMessage({ ohGlobe: 1, ...message });
  assert.ok(say({ t: "dish", v: 1, l: "2:0", s: [recipe] }));
  assert.equal(say({ t: "dish", v: 1, l: "2:0", s: recipe }), null);
  assert.equal(say({ t: "dish", v: 1, l: "2:0", s: Array(10).fill(recipe) }), null);
  assert.ok(say({ t: "season", id: "oil" }));
  assert.equal(say({ t: "season", id: "water" }), null);
});
