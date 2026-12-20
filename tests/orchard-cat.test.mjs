import assert from "node:assert/strict";
import test from "node:test";
import { INITIAL_POMODORO, normalizePomodoro, orchardCat, scheduleCat, skipPomodoroBreak, harvestOrange } from "../app/game/pomodoro.ts";

const rest = { ...INITIAL_POMODORO, phase: "break", status: "running", endsAt: 300000, basket: 4, ground: [1,0,0,0,0,0] };
const act = (state, action) => orchardCat(state, action, 50000);
const take = (state, source) => act(state, {type:"take",source});

test("cat is scheduled once per five minute break and never takes outside it", () => {
  assert.equal(scheduleCat(.35, .1), -1);
  assert.equal(scheduleCat(.349, 0), 10000);
  const planned = act(rest,{type:"schedule",at:20000});
  const visited = act(planned,{type:"visit"});
  assert.equal(act(visited,{type:"schedule",at:10000}).catAt,-1);
  assert.equal(normalizePomodoro(visited,"today").catAt,-1);
  assert.equal(skipPomodoroBreak(visited).catAt,undefined);
  for (const delta of [{phase:"focus"},{status:"paused"},{endsAt:50000},{endsAt:350001}]) {
    const state={...rest,...delta};
    assert.equal(take(state,"basket"),state);
  }
});
test("single reservation, escape, cancellation and reloading conserve counts", () => {
  const held = take(rest,"basket");
  assert.equal(held.basket,3);
  assert.equal(take(held,0),held);
  assert.equal(normalizePomodoro(held,"today").basket,4);
  assert.equal(skipPomodoroBreak(held).basket,4);
  assert.equal(act(held,{type:"cancel"}).basket,4);
  const gone=act(held,{type:"escape"});
  assert.equal(harvestOrange(gone,"basket").oranges,3);
  assert.equal(gone.carrying,undefined);
  const full=harvestOrange({...held,ripe:1},"pick");
  assert.equal(skipPomodoroBreak(full).ground.reduce((a,b)=>a+b),2);
});
test("ground slot zero, drop at click location, save, recover once",()=>{
  const held=take(rest,0);
  assert.equal(held.ground[0],0);
  assert.equal(act(held,{type:"cancel"}).ground[0],1);
  const dropped=normalizePomodoro(act(held,{type:"drop",x:99.5}),"today");
  assert.deepEqual(dropped.drops,[99.5]);
  const collect={type:"collectDrop",x:99.5};
  const recovered=act(dropped,collect);
  assert.equal(recovered.oranges,1);
  assert.equal(act(recovered,collect),recovered);
  assert.equal(take(recovered,0),recovered);
});
