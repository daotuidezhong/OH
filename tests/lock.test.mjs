import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";

const { createLock, COST } = createRequire(import.meta.url)("../electron/lock.cjs");
const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const made = (code) => { const salt = randomBytes(16); return { salt: salt.toString("hex"), hash: scryptSync(code, salt, 32, COST).toString("hex") }; };

test("only the right six digits open the door, and it stays open", async () => {
  const lock = createLock(made("314159"));
  for (const wrong of ["314158", "", "31415", "3141590", "abcdef", 314159, null, undefined, { length: 6 }]) assert.equal(await lock.tryCode(wrong), false);
  assert.equal(lock.open, false);
  assert.deepEqual(await Promise.all([lock.tryCode("000000"), lock.tryCode("314159")]), [false, true]);
  assert.equal(lock.open, true);
  assert.equal(await lock.tryCode("000000"), true);
});

test("the shipped lock keeps only a salted hash, and no page opens before it", async () => {
  const [source, main] = await Promise.all([read("../electron/lock.cjs"), read("../electron/main.cjs")]);
  assert.match(source, /salt: "[0-9a-f]{32}"[\s\S]*hash: "[0-9a-f]{64}"/);
  assert.doesNotMatch(source, /["'`]\d{6}["'`]/);
  assert.match(main, /!lock\.open && \/\\\.html\$\/i\.test\(wanted\) \? "\/lock\.html" : wanted/);
  assert.match(main, /window\.loadURL\("berry:\/\/game\/lock\.html"\);/);
  // 查更新要等进了小屋，否则“有新版本”的提示没地方显示
  assert.match(main, /if \(right && !wasOpen\)[\s\S]*did-finish-load[\s\S]*checkForUpdates[\s\S]*loadURL\("berry:\/\/game\/"\)/);
  assert.equal(main.match(/checkForUpdates/g).length, 1);
});
