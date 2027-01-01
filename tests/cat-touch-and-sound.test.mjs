import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import { catFootprint, pickStrollPath, planStroll, STROLL_STEP_CAT_WIDTHS } from "../app/game/cat-stroll.ts";
import { CAT_ANIMATION_TICK_MS, CAT_PET_FRAMES, CAT_PET_SLEEP_FRAMES } from "../app/game/cat-actions.ts";
import { INITIAL_POMODORO, rollPomodoroDay } from "../app/game/pomodoro.ts";
import { ROOM_FIXED_OBSTACLES } from "../app/game/scene.ts";
import { DEFAULT_MUSIC_LEVEL, MUSIC_MAX_VOLUME, parseSavedLevel, toPlaybackVolume } from "../app/game/volume.ts";

const inside = (point, rect) => point.x > rect.left && point.x < rect.right && point.y > rect.top && point.y < rect.bottom;

test("strolls in even stop-motion hops that hold each leg frame for two ticks", () => {
  const room = { width: 1600, height: 900 };
  const steps = planStroll([{ x: 60, y: 70 }, { x: 50, y: 70 }], room, 160);
  assert.deepEqual(steps.at(-1).point, { x: 50, y: 70 });
  assert.ok(steps.every((step) => step.direction === "left"));
  const hop = (steps[0].point.x - steps[1].point.x) * room.width / 100;
  assert.ok(Math.abs(hop - 160 * STROLL_STEP_CAT_WIDTHS) < 1);
  assert.deepEqual(steps.slice(0, 8).map((step) => step.frame), [0, 0, 1, 1, 2, 2, 3, 3]);
});

test("picks strolls that stay clear of furniture, other cats and the panels", () => {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const from = { x: 62, y: 70 };
  const other = catFootprint({ x: 54, y: 72 });
  const obstacles = [...ROOM_FIXED_OBSTACLES, other];
  let found = 0;
  for (let round = 0; round < 60; round += 1) {
    const path = pickStrollPath(from, obstacles, 78, random);
    if (!path) continue;
    found += 1;
    assert.equal(path[0], from);
    assert.ok(path.at(-1).y <= 78);
    assert.ok(path.slice(1).every((point) => !obstacles.some((rect) => inside(point, rect))));
  }
  assert.ok(found > 30);
  assert.equal(pickStrollPath(from, [{ left: 0, right: 100, top: 0, bottom: 100 }], 78, random), null);
});

test("strokes cats with whole-pixel, whole-tick poses and keeps sleepers asleep", () => {
  for (const frame of [...CAT_PET_FRAMES, ...CAT_PET_SLEEP_FRAMES]) {
    assert.equal(frame.duration % CAT_ANIMATION_TICK_MS, 0);
    assert.ok(Number.isInteger(frame.x ?? 0) && Number.isInteger(frame.y ?? 0));
    assert.notEqual(frame.pose, "walk");
  }
  assert.ok(CAT_PET_SLEEP_FRAMES.every((frame) => frame.pose === "sleep"));
});

test("clears yesterday's focus count at midnight without touching a running timer", () => {
  const running = { ...INITIAL_POMODORO, status: "running", endsAt: 5000, todayCycles: 3, totalCycles: 9, todayDate: "2026-12-22" };
  assert.equal(rollPomodoroDay(running, "2026-12-22"), running);
  assert.deepEqual(rollPomodoroDay(running, "2026-12-23"), { ...running, todayCycles: 0, todayDate: "2026-12-23" });
});

test("caps the music well below full volume and restores a saved level", () => {
  assert.equal(toPlaybackVolume(1), MUSIC_MAX_VOLUME);
  assert.equal(toPlaybackVolume(0), 0);
  assert.equal(toPlaybackVolume(9), MUSIC_MAX_VOLUME);
  assert.equal(parseSavedLevel("0"), 0);
  assert.equal(parseSavedLevel("0.35"), .35);
  for (const missing of [null, "", "loud"]) assert.equal(parseSavedLevel(missing), DEFAULT_MUSIC_LEVEL);
});

test("gives the door, purchases and the sound switch their own effects", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const body = (name) => source.slice(source.indexOf(`function ${name}(`)).split("\n  }\n")[0];
  assert.match(body("changeScene"), /if \(resting\) \{[\s\S]*return;\s*\}[\s\S]*playSound\("door"\)/, "出不了门时不响");
  for (const name of ["buyFood", "buySeed"]) assert.match(body(name), /playSound\("buy"\)/, name);
  assert.match(body("toggleSound"), /playSound\("chime"\)/);
  const sounds = await readFile(new URL("../app/game/sound.ts", import.meta.url), "utf8");
  const credits = await readFile(new URL("../public/game/sounds/CREDITS.md", import.meta.url), "utf8");
  const files = [...sounds.matchAll(/=> sample\("(\w+)"/g)].map((match) => `${match[1]}.wav`);
  assert.deepEqual(files.sort(), ["door.wav", "register.wav", "water.wav"]);
  for (const file of files) {
    await access(new URL(`../public/game/sounds/${file}`, import.meta.url));
    assert.ok(credits.includes(file), `${file} 要写明出处`);
  }
});

test("lets Enter work on every scene button and Escape close the seed storage", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  for (const name of ["kitchen-hotspot", "study-hotspot", "bar-hotspot", "theater-tv", "scene-door", "seed-storage", "watering-can"]) {
    const line = source.split("\n").find((text) => text.includes(name) && text.includes("onPointerDown"));
    assert.match(line, /onClick=\{onActivate\(/, name);
  }
  assert.match(source, /<FarmPlots [^\n]*onActivate=\{\(index, event\) => \{ if \(isDeferredActivation\(event\)\) handlePlot\(index\); \}\}/);
  assert.match(source, /event\.key !== "Escape"\) return;\s*setOverlay\(null\);\s*setSeedStorageOpen\(false\);/);
});
