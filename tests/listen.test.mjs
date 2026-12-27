import assert from "node:assert/strict";
import test from "node:test";
import { readFrame } from "../app/study/diary.ts";
import { createListen, readListen, SWAP_WAIT_MS } from "../app/study/listen.ts";
import { encodeMusicPing, encodeMusicSignal } from "../app/study/protocol.ts";

/** 两台电脑；wire 里的话要等 deliver 才送到，好摆出“两个人同时换”的局面 */
function pair() {
  const clock = { now: 1000 };
  const wire = [];
  const make = (lead) => {
    const me = { lead, now: { playing: false, trackId: null, positionMs: 0 }, tune: false, did: [], drift: [] };
    me.listen = createListen({
      now: () => clock.now, lead: () => me.lead, getNow: () => me.now, tunePlaying: () => me.tune,
      send: (frame) => wire.push([me, readFrame(JSON.stringify(frame))]),
      onSignal: async (signal) => {
        me.did.push(`${signal.type}:${signal.trackId}`);
        if (signal.type !== "cue") me.now = { playing: signal.playing, trackId: signal.trackId, positionMs: signal.positionMs, following: true };
        return "说一声";
      },
      onClock: (sample) => { me.drift.push(sample); return 0; },
      onSwap: (id) => { me.did.push(`swap:${id}`); me.now = { ...me.now, playing: false }; },
      onSwapLost: () => me.did.push("lost"),
      onTune: (frame) => me.did.push(`tune-${frame.a}:${frame.i}`),
      onSaid: (signal, said, swapped) => me.did.push(`${said}${swapped ? "（换唱片）" : ""}`),
    });
    return me;
  };
  const a = make(true), b = make(false);
  const deliver = async () => { while (wire.length) { const [from, frame] = wire.shift(); (from === a ? b : a).listen.handle(frame); await Promise.resolve(); await Promise.resolve(); } };
  const begin = async () => { a.listen.begin(); b.listen.begin(); await deliver(); };
  return { a, b, wire, clock, deliver, begin };
}

test("changing the record is followed, then both play", async () => {
  const { a, b, deliver, begin } = pair();
  await begin();
  a.listen.swap(7);
  await deliver();
  assert.deepEqual(b.did, ["swap:7"]);
  a.listen.signal({ type: "cue", playing: false, trackId: 7, positionMs: 0 });
  a.listen.signal({ type: "play", playing: true, trackId: 7, positionMs: 40 });
  await deliver();
  assert.deepEqual(b.did, ["swap:7", "cue:7", "play:7", "说一声（换唱片）"]);
  b.listen.signal({ type: "pause", playing: false, trackId: 7, positionMs: 900 });
  await deliver();
  assert.deepEqual(a.did, ["pause:7", "说一声"]);
});

test("whoever changes last wins; an exact tie goes to the one who made the code", async () => {
  const later = pair();
  await later.begin();
  later.a.listen.swap(1);
  await later.deliver();
  later.b.listen.swap(2);
  await later.deliver();
  assert.deepEqual(later.a.did, ["swap:2"]);
  later.a.listen.tune("swap", 3, 0);
  await later.deliver();
  assert.deepEqual(later.b.did, ["swap:1", "tune-swap:3"]);

  const tie = pair();
  await tie.begin();
  tie.a.listen.swap(1);
  tie.b.listen.swap(2);
  await tie.deliver();
  assert.deepEqual(tie.a.did, []);
  assert.deepEqual(tie.b.did, ["swap:1"]);
});

test("while I am changing my record, what the other side does cannot cut in", async () => {
  const { a, b, deliver, begin } = pair();
  await begin();
  a.listen.swap(5);
  b.listen.signal({ type: "pause", playing: false, trackId: 9, positionMs: 0 });
  b.listen.tune("stop", 0, 0);
  await deliver();
  assert.deepEqual(a.did, []);
});

test("walking in joins what is already playing, and the code's maker decides a clash", async () => {
  const join = pair();
  join.a.now = { playing: true, trackId: 3, positionMs: 60_000 };
  await join.begin();
  // 先连上的一边说的时候，另一边还没准备好：它连上后再说一遍
  join.a.listen.begin();
  await join.deliver();
  assert.ok(join.b.did.includes("state:3"));

  const clash = pair();
  clash.a.now = { playing: true, trackId: 3, positionMs: 0 };
  clash.b.tune = true;
  clash.a.listen.begin();
  clash.b.listen.begin();
  clash.b.listen.tune("state", 1, 5000);
  await clash.deliver();
  assert.deepEqual(clash.a.did, []);
  assert.deepEqual(clash.b.did, ["state:3", "说一声"]);
});

test("a change that never finishes gives the music back", async () => {
  const { a, b, clock, deliver, begin } = pair();
  await begin();
  a.listen.swap(7);
  await deliver();
  clock.now += SWAP_WAIT_MS + 1;
  b.listen.tick();
  assert.deepEqual(b.did, ["swap:7", "lost"]);
  a.listen.swap(8);
  await deliver();
  b.listen.end();
  assert.deepEqual(b.did.slice(2), ["swap:8", "lost"]);
  a.listen.signal({ type: "play", playing: true, trackId: 8, positionMs: 0 });
  await deliver();
  assert.equal(b.did.length, 4, "断开以后不再跟");
});

test("the follower keeps asking where the other side is", async () => {
  const { a, b, clock, deliver, begin } = pair();
  await begin();
  a.now = { playing: true, trackId: 3, positionMs: 5000 };
  b.now = { playing: true, trackId: 3, positionMs: 4000, following: true };
  for (let i = 0; i < 40; i += 1) { clock.now += 250; a.listen.tick(); b.listen.tick(); await deliver(); }
  assert.ok(b.drift.length >= 3 && b.drift.length <= 6, `问了 ${b.drift.length} 次`);
  assert.deepEqual(b.drift[0], { trackId: 3, positionMs: 5000, at: b.drift[0].at, rtt: 0 });
  assert.equal(a.drift.length, 0);
});

test("only well-formed listen-together messages are accepted", () => {
  const cue = encodeMusicSignal({ type: "cue", playing: false, trackId: 7, positionMs: 0, lead: true });
  assert.deepEqual(readListen({ t: "music", m: cue, w: 2 }), { t: "music", m: cue, w: 2 });
  assert.equal(readListen({ t: "music", m: encodeMusicPing("ab") }).w, 0);
  assert.deepEqual(readListen({ t: "tune", a: "play", i: 1, p: -550 }), { t: "tune", a: "play", i: 1, p: -550, w: 0 });
  for (const bad of [{ t: "music", m: "放歌" }, { t: "music", m: cue, w: -1 }, { t: "music", m: cue.repeat(9) }, { t: "tune", a: "ask", i: 0, p: 0 }, { t: "tune", a: "play", i: -1, p: 0 }, { t: "tune", a: "play", i: 0, p: "0" }]) assert.equal(readListen(bad), null);
});
