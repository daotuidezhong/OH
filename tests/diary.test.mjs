import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { cleanDiaryText, createDiaryLink, diaryHave, diaryLines, DIARY_PREFIX, DIARY_STORAGE_KEY, eraseLine, mergeLog, missingLogs, normalizeBook, readFrame, readHand, readLines, readShelf, readSpot, readCook, shelfCode, writeHand, writeLine } from "../app/study/diary.ts";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const pens = (...names) => () => names.shift();
const bookOf = (pen) => normalizeBook(null, pens(pen));
const texts = (book, ink = "a") => diaryLines(book, ink).map((line) => line.text);
/** 正在算的加密有几个：等它们真正算完，不靠固定时间（慢机器上固定时间不够） */
let ciphering = 0;
for (const name of ["generateKey", "exportKey", "importKey", "deriveKey", "encrypt", "decrypt"]) {
  const real = crypto.subtle[name].bind(crypto.subtle);
  Object.defineProperty(crypto.subtle, name, { configurable: true, value: (...args) => { ciphering += 1; return real(...args).finally(() => { ciphering -= 1; }); } });
}
const settle = async () => { for (let quiet = 0; quiet < 10; quiet = ciphering ? 0 : quiet + 1) await new Promise((resolve) => setImmediate(resolve)); };

/** 两台电脑和中间的服务器：wire 里是服务器看得到的全部内容 */
function pair(a, b, drop = () => false, shuffled = false) {
  const clock = { now: 1000 };
  const wire = [];
  const held = [];
  const side = (book, other) => {
    const me = { book, pen: ["", false], spots: [], heard: [] };
    me.link = createDiaryLink({ now: () => clock.now, book: () => me.book, onBook: (next) => { me.book = next; }, onPen: (...value) => { me.pen = value; }, onHand: (...value) => { me.hand = value; }, onCook: (value) => { me.cook = value; me.heard.push("cook"); }, onDish: (value) => { me.dish = value; }, onSpot: (value) => { me.spot = value; me.spots.push(value); if (value) me.heard.push("spot"); }, send: (text) => { wire.push(text); if (shuffled) held.unshift(() => other().link.handle(text)); else if (!drop(text, wire.length)) other().link.handle(text); } });
    return me;
  };
  const one = side(a, () => two);
  const two = side(b, () => one);
  const run = async (ms) => { for (let t = 0; t < ms; t += 200) { clock.now += 200; one.link.tick(); two.link.tick(); await settle(); for (const give of held.splice(0)) give(); if (shuffled) await settle(); } };
  return { one, two, wire, run };
}

test("both people see the same diary, whoever wrote first", () => {
  let a = writeLine(bookOf("aaaaaaaa"), "第一句", 10);
  let b = writeLine(bookOf("bbbbbbbb"), "第二句", 20);
  a = writeLine(a, "第三句", 30);
  const [fa, fb] = [missingLogs(a, diaryHave(b)), missingLogs(b, diaryHave(a))];
  for (const frame of fa) b = mergeLog(b, frame).book;
  for (const frame of fb) a = mergeLog(a, frame).book;
  assert.deepEqual(texts(a), ["第一句", "第二句", "第三句"]);
  assert.deepEqual(diaryLines(a, "a").map(({ id, ink, text }) => ({ id, ink, text })), diaryLines(b, "b").map(({ id, ink, text }) => ({ id, ink, text })));
  assert.deepEqual(diaryLines(b, "b").map((line) => line.mine), [false, true, false]);
});

test("merging is repeatable, notices gaps, and nobody can write with my pen", () => {
  const mine = writeLine(bookOf("aaaaaaaa"), "我写的", 1);
  const log = (from, ...lines) => ({ t: "log", pen: "bbbbbbbb", own: 1, from, e: lines.map((text, i) => ({ at: 5 + i, text })) });
  const once = mergeLog(mine, log(0, "甲", "乙")).book;
  assert.equal(mergeLog(once, log(0, "甲", "乙")).changed, false);
  assert.deepEqual(texts(mergeLog(once, log(1, "乙", "丙")).book), ["我写的", "甲", "乙", "丙"]);
  assert.equal(mergeLog(once, log(4, "丁")).gap, true);
  assert.equal(mergeLog(mine, { t: "log", pen: "aaaaaaaa", own: 1, from: 1, e: [{ at: 9, text: "冒充" }] }).changed, false);
});

test("a line can only be erased by the person who wrote it", () => {
  let a = writeLine(writeLine(bookOf("aaaaaaaa"), "留着", 1), "写错了", 2);
  a = eraseLine(a, "aaaaaaaa-1", 3);
  assert.deepEqual(texts(a), ["留着"]);
  let b = bookOf("bbbbbbbb");
  for (const frame of missingLogs(a, [])) b = mergeLog(b, frame).book;
  assert.deepEqual(texts(b), ["留着"]);
  assert.equal(eraseLine(b, "aaaaaaaa-0", 4), b);
  b = mergeLog(a, { t: "log", pen: "bbbbbbbb", own: 1, from: 0, e: [{ at: 5, erase: "aaaaaaaa-0" }] }).book;
  assert.deepEqual(texts(b), ["留着"]);
});

test("a computer that lost its diary gets its own lines back as its own", () => {
  let partner = bookOf("bbbbbbbb");
  for (const frame of missingLogs(writeLine(bookOf("aaaaaaaa"), "还在", 1), [])) partner = mergeLog(partner, frame).book;
  let fresh = bookOf("cccccccc");
  for (const frame of missingLogs(partner, diaryHave(fresh))) fresh = mergeLog(fresh, frame).book;
  assert.deepEqual(diaryLines(fresh, "a").map((line) => [line.text, line.mine]), [["还在", true]]);
});

test("the live link shows words as they are written, and the relay only sees ciphertext", async () => {
  const { one, two, wire, run } = pair(writeLine(bookOf("aaaaaaaa"), "昨天写的悄悄话", 1), bookOf("bbbbbbbb"));
  await run(800);
  assert.ok(one.link.together && two.link.together);
  assert.deepEqual(texts(two.book, "b"), ["昨天写的悄悄话"]);
  one.link.pen("我想", true);
  await run(200);
  assert.deepEqual(two.pen, ["我想", true]);
  one.link.pen("我想你了", true);
  await run(400);
  assert.deepEqual(two.pen, ["我想你了", true]);
  one.book = writeLine(one.book, "我想你了", 2000);
  one.link.wrote();
  await run(400);
  assert.deepEqual([texts(two.book, "b"), two.pen[0]], [["昨天写的悄悄话", "我想你了"], ""]);
  assert.ok(wire.every((text) => text.startsWith(DIARY_PREFIX) && text.length <= 2000 && !/悄悄话|我想/.test(text)));
});

test("lost messages and time apart are made up for", async () => {
  let a = bookOf("aaaaaaaa");
  for (let i = 0; i < 60; i += 1) a = writeLine(a, `第${i}天，`.repeat(20), i);
  const { one, two, wire, run } = pair(a, writeLine(bookOf("bbbbbbbb"), "我也写了", 5), (_text, count) => count % 4 === 0);
  await run(40_000);
  assert.equal(texts(two.book, "b").length, 61);
  assert.deepEqual(texts(one.book), texts(two.book, "b"));
  assert.ok(wire.every((text) => text.length <= 2000));
  two.link.close();
  await run(12_000);
  assert.equal(one.link.together, false);
});

// 真实的中转服务器会把几乎同时发的几条打乱次序（2026-12-24 实测）
test("messages sent together may arrive in any order", async () => {
  let a = bookOf("aaaaaaaa");
  for (let i = 0; i < 12; i += 1) a = writeLine(a, `第${i}天`.repeat(40), i);
  const { one, two, run } = pair(a, writeLine(bookOf("bbbbbbbb"), "我也写了", 5), undefined, true);
  await run(5000);
  assert.ok(one.link.together && two.link.together);
  assert.deepEqual([texts(two.book, "b").length, texts(one.book).length], [13, 13]);
  one.link.pen("晚", true);
  one.link.pen("晚安", true);
  one.book = writeLine(one.book, "晚安", 9000);
  one.link.wrote();
  await run(1000);
  assert.deepEqual([texts(two.book, "b").at(-1), two.pen[0]], ["晚安", ""]);
});

test("junk from the room is ignored", async () => {
  const { one, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"));
  assert.equal(one.link.handle("你好"), false);
  for (const text of ["", "H", "H{}", "Exxxx", `H${JSON.stringify({ s: "zzzzzzzz", k: "AAAA" })}`]) one.link.handle(DIARY_PREFIX + text);
  await run(800);
  assert.ok(one.link.together);
  assert.equal(readFrame('{"t":"log","pen":"bbbbbbbb","own":1,"from":0,"e":[{"at":1,"text":""}]}'), null);
  assert.equal(readFrame('{"t":"log","pen":"../../x","own":1,"from":0,"e":[{"at":1,"text":"a"}]}'), null);
  assert.equal(cleanDiaryText(" a\n\u2063b\u202e "), "a b");
  assert.equal(Array.from(cleanDiaryText("😀".repeat(400))).length, 300);
});

test("every pairing keeps its own diary, and it is saved with the OH backup", async () => {
  assert.equal(shelfCode(null), "solo");
  assert.equal(shelfCode({ code: "K7Q2MX", role: "member" }), "K7Q2MX");
  assert.ok(DIARY_STORAGE_KEY.startsWith("berry-"));
  const shelf = readShelf(JSON.stringify({ v: 1, books: { solo: writeLine(bookOf("aaaaaaaa"), "只给自己", 1), "../x": {} } }));
  assert.deepEqual(Object.keys(shelf.books), ["solo"]);
  assert.deepEqual(texts(shelf.books.solo), ["只给自己"]);
  assert.deepEqual(readShelf("坏了").books, {});
});

test("the diary meets in its own room, so nobody seems to be in the study room", async () => {
  const study = await read("../electron/study.cjs");
  const source = study.match(/function studyRoomCredentials[\s\S]*?\n\}/)[0] + study.match(/function bookRoomCredentials[\s\S]*?\n\}/)[0];
  const rooms = new Function(`${source}; return [studyRoomCredentials("K7Q2MX"), bookRoomCredentials("K7Q2MX")]`)();
  assert.notEqual(rooms[0].name, rooms[1].name);
  assert.deepEqual(rooms[1], { name: "OH-BOOK-K7Q2MX", password: "oh-k7q2mx-book" });
  assert.match(await read("../electron/preload.cjs"), /enter: \(room\) => ipcRenderer\.send\("study:enter", room\)/);
  assert.match(await read("../app/game/useGlobeDiary.ts"), /bridge\.enter\("book"\)[\s\S]*bridge\.leave\(\)/);
});

test("handwriting travels stroke by stroke, is kept in pieces, and comes back whole", async () => {
  const stroke = (i) => `Ab${"xYz09-_".repeat(20)}${i % 10}`;
  const drawing = Array.from({ length: 30 }, (_, i) => stroke(i)).join(".");
  const { one, two, wire, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"), undefined, true);
  await run(3000);
  one.link.hand(0, 2, `${stroke(0)}.${stroke(1)}`);
  await run(200);
  assert.deepEqual(two.hand, [0, 2, `${stroke(0)}.${stroke(1)}`]);
  const { book, parts } = writeHand(one.book, drawing, 5000);
  one.book = book;
  one.link.wrote(parts);
  assert.ok(parts > 3);
  await run(4000);
  const [line, ...rest] = diaryLines(two.book, "b");
  assert.deepEqual([line.hand, line.text, line.mine, rest.length], [drawing, "", false, 0]);
  assert.deepEqual(diaryLines(normalizeBook(JSON.parse(JSON.stringify(two.book))), "b"), [line]);
  one.book = eraseLine(one.book, diaryLines(one.book, "a")[0].id, 6000);
  one.link.wrote();
  await run(1000);
  assert.deepEqual(diaryLines(two.book, "b"), []);
  assert.ok(wire.every((text) => text.length <= 2000));
});

test("a half-arrived drawing waits, and broken strokes are refused", () => {
  const drawing = Array.from({ length: 12 }, () => "A".repeat(200)).join(".");
  const { book, parts } = writeHand(writeLine(bookOf("aaaaaaaa"), "先写一句", 1), drawing, 2);
  const cut = { ...book, pens: { aaaaaaaa: { mine: true, log: book.pens.aaaaaaaa.log.slice(0, parts) } } };
  assert.deepEqual([texts(cut), diaryLines(book, "a").length], [["先写一句"], 2]);
  for (const bad of ["", "ab", "AAAAA..AAAAA", "AAAAA <b>", "A".repeat(700), `${"A".repeat(500)}.`.repeat(30)]) assert.equal(writeHand(book, bad, 3).parts, 0);
  assert.equal(readHand(0, 1, "AAAAA.BBBBB"), null);
  assert.equal(readHand(-1, 1, "AAAAA"), null);
  assert.deepEqual(readHand(0, 0, ""), { from: 0, count: 0, strokes: "" });
});

test("a line is marked read only by the other side, survives a restart, and reaches the writer", async () => {
  const { one, two, run } = pair(writeLine(bookOf("aaaaaaaa"), "TA 还没翻开书", 1), bookOf("bbbbbbbb"), undefined, true);
  await run(4000);
  const [mine] = diaryLines(one.book, "a");
  assert.equal(mine.read, undefined);
  assert.equal(readLines(one.book, [mine.id], 2).count, 0);
  one.link.pen("还在写的草稿", true);
  await run(400);
  const { book, count } = readLines(two.book, [mine.id, "zzzzzzzz-0", "乱写"], 3);
  two.book = book;
  assert.equal(count, 1);
  two.link.saw(count);
  await run(400);
  assert.equal(diaryLines(one.book, "a")[0].read, true);
  assert.deepEqual(two.pen, ["还在写的草稿", true]);
  assert.equal(diaryLines(normalizeBook(JSON.parse(JSON.stringify(one.book))), "a")[0].read, true);
  assert.equal(readLines(two.book, [mine.id], 4).count, 0);
});

const spot = (x, extra = {}) => ({ x, z: 300, y: 100, p: -4, s: 0, b: 0, ...extra });

test("each person sees where the other one is, and nobody in between can", async () => {
  const { one, two, wire, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"));
  one.link.at(spot(120));
  await run(4000);
  assert.deepEqual(two.spot, spot(120));
  assert.equal(one.spot, null);
  two.link.at(spot(-400, { s: 3, b: 1 }));
  await run(600);
  assert.deepEqual(one.spot, spot(-400, { s: 3, b: 1 }));
  one.link.at(null);
  await run(600);
  assert.equal(two.spot, null);
  assert.ok(wire.every((text) => !text.includes('"at"') && !text.includes("-400")));
});

test("walking is sent a few times a second, and the last step always arrives", async () => {
  const { one, two, wire, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"));
  await run(4000);
  const before = wire.length;
  for (let i = 0; i < 100; i += 1) { one.link.at(spot(i)); if (i % 10 === 9) await run(200); }
  await run(400);
  assert.deepEqual(two.spot, spot(99));
  assert.ok(wire.length - before <= 18, `${wire.length - before} messages in 2.4 s`);
});

test("late positions never pull the other person back", async () => {
  const { one, two, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"), undefined, true);
  await run(6000);
  two.spots.length = 0;
  for (let i = 1; i <= 40; i += 1) { one.link.at(spot(i * 10)); await run(200); }
  await run(1000);
  const seen = two.spots.filter(Boolean).map((item) => item.x);
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
  assert.equal(seen.at(-1), 400);
});

test("a lost position is sent again, and a person who leaves disappears", async () => {
  let deaf = false;
  const { one, two, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"), () => deaf);
  await run(4000);
  deaf = true;
  one.link.at(spot(77));
  await run(400);
  deaf = false;
  await run(3400);
  assert.deepEqual(two.spot, spot(77));
  deaf = true;
  await run(12_000);
  assert.equal(two.spot, null);
  deaf = false;
  await run(4000);
  assert.deepEqual(two.spot, spot(77));
  two.link.lost();
  assert.equal(two.spot, null);
});

test("what is being cooked and every knife cut reach the other person, also when they come in later", async () => {
  let deaf = true;
  const { one, two, wire, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"), () => deaf);
  one.link.cook("1;001a;8crs;");
  await run(4000);
  assert.equal(two.cook, undefined);
  deaf = false;
  await run(4000);
  assert.equal(two.cook, "1;001a;8crs;");
  one.link.cook("1;001a;8crs9k;");
  await run(300);
  assert.equal(two.cook, "1;001a;8crs9k;");
  assert.equal(one.cook, undefined);
  const most = `9999;000000aaa;${Array(6).fill("8c".repeat(42)).join(";")}~012345ep|${"x0zz".repeat(200)}`;
  one.link.cook(most);
  await run(300);
  assert.equal(two.cook, most);
  one.link.dish({ v: 9999, l: "9999:4,9998:3,9997:2,9996:1,9995:0", s: [most] });
  await run(300);
  assert.ok(wire.every((text) => text.length <= 2000 && !text.includes("001a")));
  for (const good of ["1;", "9999;0123aaa;8c;8c;8c;8c", `1;000000;${Array(6).fill("8c".repeat(42)).join(";")}`, `1;0;${"8c".repeat(60)}`, "1;001a;8c;|g000201ek032j04gh05ai070", `1;0;|${"x0zz".repeat(200)}`]) assert.equal(readCook(good), good);
  for (const bad of [null, 5, "", "x;01", "1;01;8", "1;<b>", "1;01;8c;8c;8c;8c;8c;8c;8c", `1;0;${"8c".repeat(61)}`, "1;0;|", "1;0;|g00", "1;0;|g000|g000", `1;0;|${"x0zz".repeat(201)}`, `1;000000;${Array(6).fill("8c".repeat(60)).join(";")}|${"x0zz".repeat(200)}`]) assert.equal(readCook(bad), null);
});

test("whoever comes in later hears about the knife cuts before how far the cooking has got", async () => {
  const { one, two, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"));
  one.link.cook("1;001a;8crs;");
  one.link.at({ x: 195, z: -643, y: 0, p: 0, s: 0, b: 0 });
  await run(2000);
  assert.deepEqual(two.heard.slice(0, 2), ["cook", "spot"]);
});

test("moving a dish or taking a bite sends only where the dishes are, not every recipe again", async () => {
  const { one, two, wire, run } = pair(bookOf("aaaaaaaa"), bookOf("bbbbbbbb"));
  await run(3000);
  const recipe = "1;001a;8crs;|g000201ek032j04gh05ai070";
  one.link.dish({ v: 1, l: "1:0", s: [recipe] });
  await run(300);
  assert.deepEqual(two.dish, { v: 1, l: "1:0", s: recipe });
  const before = wire.length;
  one.link.dish({ v: 2, l: "1:5", s: [recipe] });
  await run(300);
  assert.deepEqual(two.dish, { v: 2, l: "1:5", s: "" });
  one.link.dish({ v: 3, l: "1:5:1", s: [recipe] });
  await run(300);
  assert.deepEqual(two.dish, { v: 3, l: "1:5:1", s: "" });
  assert.ok(wire.length > before);
  await run(6000);
  assert.deepEqual(two.dish, { v: 3, l: "1:5:1", s: recipe });
});

test("positions outside the house and garden are ignored", () => {
  assert.deepEqual(readSpot(spot(5)), spot(5));
  for (const bad of [null, 3, {}, spot(5000), spot(1.5), spot(5, { s: 9 }), spot(5, { y: -1 }), spot("5")]) assert.equal(readSpot(bad), null);
  assert.deepEqual(readSpot(spot(5, { e: 3, n: 12 })), spot(5, { e: 3, n: 12 }));
  assert.deepEqual(readSpot(spot(5, { e: 99, n: -1 })), spot(5));
  assert.deepEqual(readSpot(spot(5, { c: [1, 1250, 0, 40, 4, 800, 996, 640, 3361] })), spot(5, { c: [1, 1250, 0, 40, 4, 800, 996, 640, 3361] }));
  for (const c of [[1, 1250, 0, 1], [0, 1, 1, 0, 0, 0, 0, 0, 0], [1, -1, 0, 0, 0, 0, 0, 0, 0], [1, 20001, 0, 0, 0, 0, 0, 0, 0], [1, 1.5, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 5, 0, 0, 0, 0], [1, 0, 0, 0, 0, 801, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 46656, 0], [1, 0, 0, 0, 0, 0, 0, 0, 3362], [1, "5", 0, 0, 0, 0, 0, 0, 0], [1, 1250, 0, 40, 3, 300, 996], "1,2,3,0", { length: 9 }]) assert.deepEqual(readSpot(spot(5, { c })), spot(5));
  assert.deepEqual(readFrame(JSON.stringify({ t: "at", a: null })), { t: "at", a: null });
  assert.equal(readFrame(JSON.stringify({ t: "at", a: { x: 1 } })), null);
  assert.equal(readFrame(JSON.stringify({ t: "at" })), null);
});
