import assert from "node:assert/strict";
import test from "node:test";
import { cupLabel, drinkJuice, INITIAL_JUICE, juiceEffect, maxSqueezable, normalizeJuice, squeezeOranges } from "../app/game/juice.ts";
import { skipPomodoroBreak, resetPomodoro, POMODORO_BREAK_MS, harvestOrange, normalizePomodoro, INITIAL_POMODORO, POMODORO_FOCUS_MS, POMODORO_REWARD, settlePomodoro, startPomodoro } from "../app/game/pomodoro.ts";

test("six oranges fill one 300ml cup, three make half", () => {
  const basket = { ...INITIAL_JUICE, oranges: 10 };
  const half = squeezeOranges(basket, 3);
  assert.equal(half.juiceMl, 150);
  assert.equal(half.oranges, 7);
  assert.equal(cupLabel(half.juiceMl), "半杯");
  assert.equal(maxSqueezable(half), 3, "杯子只剩 3 个的空间");
  const full = squeezeOranges(half, 9);
  assert.equal(full.juiceMl, 300);
  assert.equal(full.oranges, 4);
  assert.equal(cupLabel(full.juiceMl), "满满一杯");
  assert.equal(squeezeOranges(full, 1), full, "满杯不能再榨");
  assert.equal(squeezeOranges({ ...INITIAL_JUICE, oranges: 2 }, 5).juiceMl, 100, "橙子不够就只榨有的");
});

test("drinking juice gives a berry bonus for the next focus", () => {
  assert.equal(juiceEffect(50).bonus, 1);
  assert.equal(juiceEffect(150).bonus, 3);
  assert.equal(juiceEffect(300).bonus, 8, "满杯额外 +2");
  const { state, effect } = drinkJuice({ ...INITIAL_JUICE, juiceMl: 300 });
  assert.equal(effect.full, true);
  assert.equal(state.juiceMl, 0);
  assert.equal(state.juiceBonus, 8);
  assert.equal(state.cupsDrunk, 1);
  assert.equal(drinkJuice(INITIAL_JUICE).state, INITIAL_JUICE, "空杯不能喝");
});

test("a finished focus adds an orange and pays out the juice bonus", () => {
  const running = startPomodoro({ ...INITIAL_POMODORO, juiceBonus: 3, oranges: 1 }, 0);
  const result = settlePomodoro(running, "2026-12-16", POMODORO_FOCUS_MS + 1);
  assert.equal(result.reward, POMODORO_REWARD + 3);
  assert.equal(result.juiceBonus, 3);
  assert.equal(result.state.ripe, 1);
  assert.equal(result.state.oranges, 1);
  assert.equal(harvestOrange(harvestOrange(result.state, "pick"), "basket").oranges, 2);
  assert.equal(result.state.juiceBonus, 0);
});

test("old saves turn finished focus cycles into oranges", () => {
  assert.equal(normalizeJuice(undefined, 7).oranges, 7);
  assert.equal(normalizeJuice({ oranges: 2 }, 7).oranges, 2);
  assert.equal(normalizeJuice({ juiceMl: 999 }).juiceMl, 300);
});

test("orchard saves overflow, collects once and reuses the emptied basket", () => {
  let state = { ...INITIAL_POMODORO, ripe: 12, oranges: 3 };
  for (let i = 0; i < 12; i++) state = harvestOrange(state, "pick");
  state = normalizePomodoro(state, "2026-12-17");
  assert.equal(state.basket, 4);
  assert.deepEqual(state.ground, [2, 2, 1, 1, 1, 1]);
  assert.equal(harvestOrange(state, "pick"), state);
  state = harvestOrange(harvestOrange(state, "basket"), "basket");
  assert.equal(state.oranges, 7);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) state = harvestOrange(state, i);
  assert.equal(state.oranges, 15);
  assert.equal(harvestOrange({ ...state, ripe: 1 }, "pick").basket, 1);
});

test("unpicked fruit falls once when rest ends, is skipped or reset", () => {
  const focus = startPomodoro(INITIAL_POMODORO, 0);
  const rest = settlePomodoro(focus, "today", POMODORO_FOCUS_MS).state;
  const end = POMODORO_FOCUS_MS + POMODORO_BREAK_MS;
  assert.equal(settlePomodoro(rest, "today", end - 1).state.ripe, 1);
  const ready = settlePomodoro(rest, "today", end).state;
  assert.equal(ready.ripe, 0);
  assert.equal(ready.basket, 1);
  assert.deepEqual(skipPomodoroBreak(rest), ready);
  assert.deepEqual(resetPomodoro(rest), ready);
  assert.deepEqual(settlePomodoro(focus, "today", end + 1).state, ready);
  assert.deepEqual(skipPomodoroBreak(harvestOrange(rest, "pick")), ready);
  const next = startPomodoro(ready, end);
  assert.equal(next.ripe, 0);
  assert.equal(settlePomodoro(next, "today", next.endsAt).state.ripe, 1);
});

test("a full basket spills to the lowest pile and old saves keep all fruit", () => {
  const old = { ...INITIAL_POMODORO, basket: 4, ground: [2, 1, 0, 0, 1, 3], ripe: 14 };
  assert.deepEqual(resetPomodoro({ ...old, ripe: 1 }).ground, [2, 1, 1, 0, 1, 3]);
  let picked = old;
  while (picked.ripe) picked = harvestOrange(picked, "pick");
  assert.deepEqual(normalizePomodoro(old, "today"), normalizePomodoro(picked, "today"));
});
