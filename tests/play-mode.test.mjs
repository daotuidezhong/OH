import assert from "node:assert/strict";
import test from "node:test";
import { isPlayMode, nextPlayMode, pickNextIndex, PLAY_MODES } from "../app/game/music.ts";

// 播放方式：顺序、列表循环、单曲循环、随机
test("the mode button cycles through all four ways to play", () => {
  assert.deepEqual(PLAY_MODES.map((item) => item.label), ["顺序播放", "列表循环", "单曲循环", "随机播放"]);
  assert.equal(nextPlayMode("order"), "loop");
  assert.equal(nextPlayMode("loop"), "single");
  assert.equal(nextPlayMode("single"), "shuffle");
  assert.equal(nextPlayMode("shuffle"), "order");
  assert.equal(isPlayMode("shuffle"), true);
  assert.equal(isPlayMode("bogus"), false);
  assert.equal(isPlayMode(null), false);
});

test("in order the list stops after the last song, but the buttons still wrap", () => {
  assert.equal(pickNextIndex("order", 5, 2, 1, true), 3);
  assert.equal(pickNextIndex("order", 5, 4, 1, true), null, "放完最后一首就停");
  assert.equal(pickNextIndex("order", 5, 4, 1, false), 0, "点下一首还是回到第一首");
  assert.equal(pickNextIndex("order", 5, 0, -1, false), 4);
});

test("list loop goes back to the start after the last song", () => {
  assert.equal(pickNextIndex("loop", 5, 4, 1, true), 0);
  assert.equal(pickNextIndex("loop", 5, 1, 1, true), 2);
});

test("single loop replays the same song when it ends, and the buttons still change songs", () => {
  assert.equal(pickNextIndex("single", 5, 3, 1, true), 3);
  assert.equal(pickNextIndex("single", 5, 3, 1, false), 4);
  assert.equal(pickNextIndex("single", 5, 3, -1, false), 2);
});

test("shuffle never picks the song that is playing, unless it is the only one", () => {
  for (const r of [0, 0.2, 0.5, 0.79, 0.999]) {
    const next = pickNextIndex("shuffle", 5, 2, 1, true, () => r);
    assert.notEqual(next, 2);
    assert.ok(next >= 0 && next < 5);
  }
  assert.equal(pickNextIndex("shuffle", 1, 0, 1, true, () => 0.5), 0);
  const seen = new Set(Array.from({ length: 4 }, (_, i) => pickNextIndex("shuffle", 5, 2, 1, true, () => i / 4)));
  assert.deepEqual([...seen].sort(), [0, 1, 3, 4], "其余每一首都可能被挑到");
});

test("with nothing playing yet, next starts at the top and previous at the bottom", () => {
  assert.equal(pickNextIndex("order", 5, -1, 1, false), 0);
  assert.equal(pickNextIndex("loop", 5, -1, -1, false), 4);
  assert.equal(pickNextIndex("shuffle", 5, -1, 1, false, () => 0.6), 3);
  assert.equal(pickNextIndex("loop", 0, -1, 1, false), null);
});
