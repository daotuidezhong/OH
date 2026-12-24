import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import {
  buildSharedPlan, createPlanAssembler, decodeSharedPlan, encodePoke, encodeSharedPlan, isStudyConfig, parseStudyMessage,
  PLAN_CHUNK, PLAN_PREFIX, planMessages, sharedItemsAt, sharedWeekDates, studyRoomCredentials, taskEvents, encodeTaskEvent, describeTaskEvent, TASK_PREFIX,
} from "../app/study/protocol.ts";
import { roomCredentials } from "../app/theater/protocol.ts";
import { INITIAL_PLANNER } from "../app/game/planner/planner.ts";
import { PLANNER_BOARD, PLANNER_PAPER, SPRITES, STAGE_H, STAGE_W, seatOf, WINDOW } from "../app/study/stageLayout.ts";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

function samplePlanner() {
  const task = (id, title, date, slot, extra = {}) => ({
    id, title, date, slot, startTime: null, endTime: null, location: "图书馆", note: "私人备注", priority: null, color: "sky",
    order: 0, createdAt: "2026-12-01T08:00:00", completedAt: null, rewarded: false, pomodoros: 2, ...extra,
  });
  return {
    ...INITIAL_PLANNER,
    courses: [{ id: "c1", title: "高等数学", weekday: 1, startTime: "08:00", endTime: "09:40", location: "A101", note: "", startWeek: 1, endWeek: 20, parity: "all", color: "berry", priority: null, createdAt: "2026-09-01T00:00:00" }],
    tasks: [
      task("t1", "背单词", "2026-12-07", "evening"),
      task("t2", "交实验报告", "2026-12-08", "afternoon", { completedAt: "2026-12-08T15:00:00", color: "sage" }),
      task("t3", "很久以前的事", "2026-11-01", "morning"),
      task("t4", "下周的复习", "2026-12-16", "morning", { color: "lilac" }),
    ],
  };
}

test("the study room has its own VideoTogether room, separate from the theater", () => {
  assert.notDeepEqual(studyRoomCredentials("K7Q2MX"), roomCredentials("K7Q2MX"));
  assert.deepEqual(studyRoomCredentials("K7Q2MX"), { name: "OH-STUDY-K7Q2MX", password: "oh-k7q2mx-study" });
  assert.ok(isStudyConfig({ code: "K7Q2MX", role: "member" }));
  assert.ok(!isStudyConfig({ code: "K7Q2MX", role: "guest" }));
  // 身份固定、两台电脑一样：生成码的那台是右边的小熊，加入的那台是左边的小兔，和谁先进门无关
  assert.equal(seatOf("master"), "right");
  assert.equal(seatOf("member"), "left");
  assert.equal(seatOf(undefined), "right");
});

test("shares this week and next week, with finished tasks ticked and private fields left out", () => {
  const plan = buildSharedPlan(samplePlanner(), "2026-12-09", Date.parse("2026-12-09T20:00:00"));
  assert.equal(plan.start, "2026-12-07");
  assert.deepEqual(sharedWeekDates(plan, 0), ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
  assert.deepEqual(plan.items.map((item) => item.title), ["高等数学", "背单词", "交实验报告", "高等数学", "下周的复习"]);
  assert.equal(plan.items.find((item) => item.title === "交实验报告").done, true);
  assert.equal(plan.items.find((item) => item.title === "背单词").done, false);
  // 上完的课也在（TA 想看一整周），但课程不会被标成“完成”
  assert.ok(plan.items.filter((item) => item.course).every((item) => !item.done));
  const wire = encodeSharedPlan(plan);
  assert.doesNotMatch(wire, /图书馆|私人备注|很久以前/);
});

test("round-trips a plan through chunked chat messages, in any order", () => {
  const planner = samplePlanner();
  for (let index = 0; index < 60; index += 1) planner.tasks.push({ ...planner.tasks[0], id: `x${index}`, title: `第 ${index} 个很长很长的待办事项标题`, date: "2026-12-10" });
  const plan = buildSharedPlan(planner, "2026-12-09", 1_765_000_000_000);
  const messages = planMessages(plan);
  assert.ok(messages.length > 1);
  assert.ok(messages.every((message) => message.startsWith(PLAN_PREFIX) && message.length <= PLAN_CHUNK + 40));
  const assemble = createPlanAssembler();
  let result = null;
  for (const message of [...messages].reverse()) {
    const parsed = parseStudyMessage(message);
    assert.equal(parsed.kind, "plan");
    result = assemble(parsed) ?? result;
  }
  assert.deepEqual(result, plan);
  assert.equal(sharedItemsAt(result, "2026-12-10", "evening").length, 60);
});

test("a newer plan replaces a half-received older one", () => {
  const assemble = createPlanAssembler();
  const big = samplePlanner();
  for (let index = 0; index < 40; index += 1) big.tasks.push({ ...big.tasks[0], id: `y${index}`, title: `待办 ${index} ${"字".repeat(20)}` });
  const old = planMessages(buildSharedPlan(big, "2026-12-09", 1000), "old");
  assert.equal(assemble(parseStudyMessage(old[0])), null);
  const fresh = buildSharedPlan(samplePlanner(), "2026-12-09", 2000);
  const [only] = planMessages(fresh, "new");
  assert.deepEqual(assemble(parseStudyMessage(only)), fresh);
});

test("chat text is cleaned and other control signals stay invisible", () => {
  assert.deepEqual(parseStudyMessage("  加油  "), { kind: "chat", text: "加油" });
  assert.deepEqual(parseStudyMessage("⁣OH:HAND"), { kind: "control" });
  assert.deepEqual(parseStudyMessage("⁣OH:HERE"), { kind: "control" });
  assert.equal(parseStudyMessage("   "), null);
  assert.equal(parseStudyMessage(42), null);
  assert.equal(parseStudyMessage(`${PLAN_PREFIX}abc:3:2:x`), null);
});

test("rejects or trims a malformed plan from the other computer", () => {
  assert.equal(decodeSharedPlan("not json"), null);
  assert.equal(decodeSharedPlan(JSON.stringify([2, 1, "2026-12-07", 1, null, []])), null);
  const plan = decodeSharedPlan(JSON.stringify([1, 5, "2026-12-07", 1, 999, [
    ["2026-12-07", 9, "<b>ok</b>\u0000", "25:00", "09:00", 99, 1, 1],
    ["bad-date", 0, "x", "", "", 0, 0, 0],
    "garbage",
    ["2026-12-08", 1, "", "", "", 0, 0, 0],
  ]]));
  assert.equal(plan.week, null);
  assert.equal(plan.items.length, 1);
  assert.deepEqual(plan.items[0], { date: "2026-12-07", slot: "morning", title: "<b>ok</b>", startTime: null, endTime: "09:00", color: "berry", course: true, done: true });
});

test("study art is cut to the reference stage and the layout matches the build script", async () => {
  const layout = JSON.parse(await read("../build/art/study-ref/layout.json"));
  assert.deepEqual(layout.size, [STAGE_W, STAGE_H]);
  assert.deepEqual(layout["doll-left"], [SPRITES.dollLeft.x, SPRITES.dollLeft.y, SPRITES.dollLeft.w, SPRITES.dollLeft.h]);
  assert.deepEqual(layout["doll-right"], [SPRITES.dollRight.x, SPRITES.dollRight.y, SPRITES.dollRight.w, SPRITES.dollRight.h]);
  for (const file of ["room", "doll-left", "doll-right", "glass"]) await access(new URL(`../public/study/${file}.webp`, import.meta.url));
  // 纸在板子里、窗户在舞台里
  assert.ok(PLANNER_PAPER.x > PLANNER_BOARD.x && PLANNER_PAPER.x + PLANNER_PAPER.w < PLANNER_BOARD.x + PLANNER_BOARD.w);
  assert.ok(WINDOW.x > 0 && WINDOW.x + WINDOW.w < STAGE_W);
  const css = await read("../app/study/study.css");
  assert.match(css, /\.study-snow \{[^}]*mask: var\(--glass-mask\) calc\(var\(--u\) \* -575\) calc\(var\(--u\) \* -97\) \/ calc\(var\(--u\) \* 1672\) calc\(var\(--u\) \* 941\)/);
});

test("the room bookshelf opens the study room, which holds the planner and the vinyl player", async () => {
  const source = await read("../app/page.tsx");
  const css = await read("../app/globals.css");
  const room = await read("../app/study/StudyRoom.tsx");
  assert.match(source, /className="study-hotspot room-hint" data-hint="进入自习室" onPointerDown=\{\(event\) => \{ event\.stopPropagation\(\); setDecorating\(false\); setStudyOpen\(true\); \}\}/);
  assert.doesNotMatch(source, /PlannerWall|music-hotspot/);
  assert.match(source, /<StudyRoom[\s\S]*bridge=\{typeof window !== "undefined" \? window\.gameUpdater\?\.study : undefined\}[\s\S]*onOpenMusic=\{\(\) => openOverlay\("music"\)\}/);
  assert.match(css, /\.study-hotspot \{ left: 83\.8%; top: 22\.5%; width: 11\.6%; height: 27\.5%; \}/);
  // 进门开始同步，离开（卸载）就停：在自习室里 = 在线
  assert.match(room, /bridge\.enter\(\);[\s\S]*return \(\) => \{\s*bridge\.leave\(\);/);
  assert.match(room, /if \(page === "mine"\) onOpenPlanner\(rect\);\s*else setShowPartnerPlan\(true\);/);
});

test("the main process keeps a hidden, muted VideoTogether view only while the study room is open", async () => {
  const main = await read("../electron/main.cjs");
  const preload = await read("../electron/preload.cjs");
  const study = await read("../electron/study.cjs");
  const packageJson = JSON.parse(await read("../package.json"));
  const { studyRoomCredentials: electronCredentials, SYNC_URL } = createRequire(import.meta.url)("../electron/study.cjs");
  assert.deepEqual(electronCredentials("K7Q2MX"), studyRoomCredentials("K7Q2MX"));
  assert.match(SYNC_URL, /^https:\/\/www\.bilibili\.com\//);
  assert.match(main, /setupStudy\(\{ window, configFile: path\.join\(app\.getPath\("userData"\), "study\.json"\), theaterConfigFile: path\.join\(app\.getPath\("userData"\), "theater\.json"\) \}\)/);
  assert.match(preload, /study: \{[\s\S]*study:init[\s\S]*study:config[\s\S]*study:send[\s\S]*study:enter[\s\S]*study:leave[\s\S]*study:state/);
  assert.match(study, /setAudioMuted\(true\)/);
  assert.match(study, /sandbox: true, backgroundThrottling: false, focusOnNavigation: false/, "看不见的视图不抢键盘焦点");
  assert.match(study, /setBounds\(\{ x: 0, y: 0, width: 0, height: 0 \}\)/);
  assert.match(study, /event\.sender === window\.webContents/);
  assert.ok(packageJson.build.files.includes("electron/*.cjs"));
});

test("the window shows OH's snowy forest, getting lighter and darker with the time of day", async () => {
  const { skyAt, shanghaiMinutes, skySrc, NIGHT_DARK } = await import("../app/study/windowSky.ts");
  const at = (hour, minute = 0) => skyAt(hour * 60 + minute);
  assert.deepEqual([at(8).from, at(8).mix, at(8).dark], ["morning", 0, 0]);
  assert.deepEqual([at(13).from, at(13).dark], ["noon", 0]);
  assert.deepEqual([at(18).from, at(18).dark], ["evening", 0]);
  assert.equal(at(23).dark, NIGHT_DARK);
  assert.equal(at(2).dark, NIGHT_DARK);
  // 傍晚到夜里是一点点暗下去的，清晨一点点亮起来
  assert.ok(at(19, 30).dark > 0 && at(19, 30).dark < NIGHT_DARK);
  const dawn = at(5, 45);
  assert.ok(dawn.from === "evening" && dawn.to === "morning" && dawn.mix > 0 && dawn.mix < 1 && dawn.dark < NIGHT_DARK);
  const noonToDusk = at(16);
  assert.ok(noonToDusk.from === "noon" && noonToDusk.to === "evening" && noonToDusk.mix > 0 && noonToDusk.mix < 1);
  assert.ok(at(13).light > at(8).light && at(8).light > at(23).light);
  assert.equal(shanghaiMinutes(new Date("2026-12-07T05:30:00Z")), 13 * 60 + 30);
  for (const image of ["morning", "noon", "evening"]) await access(new URL(`../public${skySrc(image)}`, import.meta.url));
  const room = await read("../app/study/StudyRoom.tsx");
  assert.match(room, /<WindowView minutes=\{skyMinutes\} \/>\s*<Snowfall \/>/);
});

test("the two orange clocks run together, and chat waits for a break or a pause", async () => {
  const {
    adoptPomodoroSignal, chatLockedByFocus, decodePomodoroSignal, encodePomodoroSignal, pomodoroSignal, shouldAdoptPomodoro,
  } = await import("../app/study/protocol.ts");
  const { INITIAL_POMODORO, POMODORO_FOCUS_MS, startPomodoro, pausePomodoro } = await import("../app/game/pomodoro.ts");
  const mine = startPomodoro(INITIAL_POMODORO, 1_000);
  const signal = pomodoroSignal("start", mine, 61_000, true);
  assert.deepEqual(signal, { type: "start", phase: "focus", status: "running", remainingMs: POMODORO_FOCUS_MS - 60_000, lead: true });
  const wire = encodePomodoroSignal(signal);
  assert.ok(wire.startsWith("⁣OH:POMO:"));
  assert.deepEqual(parseStudyMessage(wire), { kind: "pomodoro", signal });
  // TA 收到后按自己收到的时刻重新算结束时间；完成次数、草莓不动
  const theirs = adoptPomodoroSignal({ ...INITIAL_POMODORO, totalCycles: 3, earnedBerries: 15 }, signal, 500_000);
  assert.equal(theirs.endsAt, 500_000 + POMODORO_FOCUS_MS - 60_000);
  assert.deepEqual([theirs.status, theirs.totalCycles, theirs.earnedBerries], ["running", 3, 15]);
  // 专注时锁聊天；暂停、休息、没开始都能说话
  assert.equal(chatLockedByFocus(theirs), true);
  assert.equal(chatLockedByFocus(pausePomodoro(theirs, 600_000)), false);
  assert.equal(chatLockedByFocus({ ...theirs, phase: "break" }), false);
  assert.equal(chatLockedByFocus(INITIAL_POMODORO), false);
  // 进门对齐：我没在用就跟着 TA；两边都在走，以创建房间的一边为准；点按钮的信号总是跟
  const memberState = decodePomodoroSignal(encodePomodoroSignal(pomodoroSignal("state", mine, 2_000, false)));
  assert.equal(shouldAdoptPomodoro(memberState, INITIAL_POMODORO), true);
  assert.equal(shouldAdoptPomodoro(memberState, mine), false);
  assert.equal(shouldAdoptPomodoro({ ...memberState, lead: true }, mine), true);
  assert.equal(shouldAdoptPomodoro({ ...memberState, type: "pause" }, mine), true);
  // 乱发的、超长的都挡掉
  assert.equal(decodePomodoroSignal("⁣OH:POMO:start:focus:running:abc:1"), null);
  assert.equal(decodePomodoroSignal("⁣OH:POMO:explode:focus:running:1:1"), null);
  assert.equal(decodePomodoroSignal("⁣OH:POMO:start:focus:running:99999999:1").remainingMs, POMODORO_FOCUS_MS);
});

test("the windowsill orange clock opens the focus clock, and the page relays button presses to the study room", async () => {
  const source = await read("../app/page.tsx");
  const room = await read("../app/study/StudyRoom.tsx");
  const { ORANGE_CLOCK } = await import("../app/study/stageLayout.ts");
  assert.ok(ORANGE_CLOCK.x > WINDOW.x && ORANGE_CLOCK.x + ORANGE_CLOCK.w < WINDOW.x + WINDOW.w);
  assert.match(room, /study-clock[\s\S]{0,200}style=\{place\(ORANGE_CLOCK\)\} onClick=\{onOpenPomodoro\}/);
  assert.match(room, /disabled=\{!desktop \|\| focusLocked\}/);
  for (const [fn, type] of [["startPomodoroTimer", "start"], ["pausePomodoroTimer", "pause"], ["resetPomodoroTimer", "reset"], ["skipCurrentBreak", "skip"]]) {
    assert.match(source, new RegExp(`function ${fn}\\(\\) \\{\\r?\\n[^\\n]*pendingStudyPomodoro\\.current = "${type}";`));
  }
  // TA 的信号照着改，不再发回去
  assert.match(source, /function applyStudyPomodoro\(signal: PomodoroSignal\) \{[\s\S]*?pendingStudyPomodoro\.current = null;/);
  assert.match(source, /onPomodoroSignal=\{applyStudyPomodoro\}/);
});

test("the vinyl plays in sync: same song, same second, and a pause stops both", async () => {
  const { decodeMusicSignal, encodeMusicSignal, MUSIC_DRIFT_MS, needsMusicSeek, shouldAdoptMusic } = await import("../app/study/protocol.ts");
  const signal = { type: "play", playing: true, trackId: 2623215876, positionMs: 61_250, lead: false };
  const wire = encodeMusicSignal(signal);
  assert.ok(wire.startsWith("⁣OH:MUSIC:"));
  assert.deepEqual(parseStudyMessage(wire), { kind: "music", signal });
  assert.deepEqual(decodeMusicSignal(encodeMusicSignal({ ...signal, type: "pause", playing: false })), { ...signal, type: "pause", playing: false });
  assert.equal(decodeMusicSignal("⁣OH:MUSIC:play:1:abc:0:0"), null);
  assert.equal(decodeMusicSignal("⁣OH:MUSIC:shuffle:1:1:0:0"), null);
  // 进门对齐：我没在放就跟；两边都在放，以创建房间的一边为准；点按钮的总是跟
  assert.equal(shouldAdoptMusic({ ...signal, type: "state" }, false), true);
  assert.equal(shouldAdoptMusic({ ...signal, type: "state" }, true), false);
  assert.equal(shouldAdoptMusic({ ...signal, type: "state", lead: true }, true), true);
  assert.equal(shouldAdoptMusic(signal, true), true);
  // 差一点点不拖进度条，差多了才对齐
  assert.equal(needsMusicSeek(60_000, 60_000 + MUSIC_DRIFT_MS - 1), false);
  assert.equal(needsMusicSeek(10_000, 60_000), true);
  const source = await read("../app/page.tsx");
  // 我点的（播放、换歌、一首放完自动下一首、暂停）发给 TA；TA 的照着放，不再发回去
  assert.match(source, /function playTrack\(track: PlaylistTrack, origin: "me" \| "partner" = "me", positionMs\?: number, positionAt\?: number\)[\s\S]*?if \(origin === "me"\) studyMusicLink\.current\?\.\(\{ type: "play"/);
  assert.match(source, /studyMusicLink\.current\?\.\(\{ type: "pause"[\s\S]*?restoreBackgroundMusic\(\);/);
  assert.match(source, /function applyStudyMusic\(signal: MusicSignal, timing\?: MusicTiming\)[\s\S]*?\.track\(signal\.trackId\)[\s\S]*?playTrack\(track, "partner", signal\.positionMs, timing\?\.positionAt\)/);
  assert.match(source, /onMusicSignal=\{applyStudyMusic\}/);
});

test("starting a focus round tucks the window away and a break or pause brings it back", async () => {
  const source = await read("../app/page.tsx");
  const main = await read("../electron/main.cjs");
  const preload = await read("../electron/preload.cjs");
  const css = await read("../app/study/study.css");
  assert.match(source, /if \(focusRunning && !was && focusMinimize\) focusWindow\.enter\(\);\s*else if \(!focusRunning && was\) focusWindow\.leave\(\);/);
  // 刚打开游戏时读到的“专注中”不算，不会一启动就收起
  assert.match(source, /if \(!focusWindow \|\| was === null\) return;/);
  assert.match(source, /className="pomodoro-minimize-toggle"/);
  assert.match(preload, /focusWindow: \{[\s\S]*focus-window:enter[\s\S]*focus-window:leave/);
  // 收起时留下橙子小窗；只恢复我们自己收起来的窗口
  assert.match(main, /ipcMain\.on\("focus-window:enter"[\s\S]*?openPomodoroMini\(\);\s*window\.minimize\(\);/);
  assert.match(main, /ipcMain\.on\("focus-window:leave"[\s\S]*?!focusMinimized\) return;[\s\S]*?window\.restore\(\)/);
  // 唱片机、计划板、橙子钟鼠标移上去不再有一圈光框
  assert.doesNotMatch(css, /\.study-(record|board|clock):is\(:hover, :focus-visible\)( |::after )\{ box-shadow/);
});

test("the desktop app serves audio files in ranges so the player can jump to TA's second", async () => {
  const { isAudioFile, parseRange, serveAudio } = createRequire(import.meta.url)("../electron/media-range.cjs");
  assert.equal(isAudioFile("/x/music/tracks/1.mp3"), true);
  assert.equal(isAudioFile("/x/index.html"), false);
  assert.equal(parseRange(null, 1000), undefined);
  assert.deepEqual(parseRange("bytes=0-", 1000), { start: 0, end: 999 });
  assert.deepEqual(parseRange("bytes=100-199", 1000), { start: 100, end: 199 });
  assert.deepEqual(parseRange("bytes=900-5000", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseRange("bytes=-100", 1000), { start: 900, end: 999 });
  assert.equal(parseRange("bytes=1000-", 1000), null);
  assert.equal(parseRange("bytes=5-2", 1000), null);
  assert.equal(parseRange("items=0-1", 1000), null);
  const { mkdtemp, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const path = join(await mkdtemp(join(tmpdir(), "oh-audio-")), "song.mp3");
  await writeFile(path, Buffer.alloc(50_000, 7));
  const whole = serveAudio(path, null);
  assert.equal(whole.status, 200);
  assert.equal(whole.headers.get("accept-ranges"), "bytes");
  await whole.body.cancel();
  const part = serveAudio(path, "bytes=1000-1999");
  assert.equal(part.status, 206);
  assert.match(part.headers.get("content-range"), /^bytes 1000-1999\/\d+$/);
  assert.equal((await part.arrayBuffer()).byteLength, 1000);
  assert.equal(serveAudio(path, "bytes=999999999-").status, 416);
  const main = await read("../electron/main.cjs");
  assert.match(main, /if \(isAudioFile\(file\) && fs\.existsSync\(file\)\) return serveAudio\(file, request\.headers\.get\("range"\)\);/);
});

test("leaving the study room says goodbye first, and puts the orange clock away", async () => {
  const study = await read("../electron/study.cjs");
  const main = await read("../electron/main.cjs");
  const preload = await read("../electron/preload.cjs");
  const page = await read("../app/page.tsx");
  // 先让 TA 那边知道，再关同步视图
  assert.match(study, /__ohTheater\.leave\(\)[\s\S]*GOODBYE_GRACE_MS[\s\S]*closeView\(view\)/);
  assert.match(study, /window\.on\("close", \(\) => \{[\s\S]*__ohTheater\.leave\(\)/);
  assert.doesNotMatch(study, /window\.on\("close", \(event\)/, "不拦着关窗口（退出、安装更新要能直接关）");
  // 自己离开：橙子钟清零、窗口和小窗都关；不发给 TA
  assert.match(page, /onClose=\{leaveStudyRoom\}/);
  assert.match(page, /function leaveStudyRoom\(\) \{[\s\S]*pendingStudyPomodoro\.current = null;[\s\S]*resetPomodoro\(current\.pomodoro\)[\s\S]*setOverlay\(null\)[\s\S]*pomodoroMini\?\.close\?\.\(\)/);
  assert.match(preload, /close: \(\) => ipcRenderer\.send\("pomodoro-mini:close"\)/);
  assert.match(main, /ipcMain\.on\("pomodoro-mini:close"[\s\S]*event\.sender === window\.webContents[\s\S]*pomodoroMiniWindow\.close\(\)/);
});

test("plan items no longer start their own focus round", async () => {
  const page = await read("../app/page.tsx");
  for (const file of ["PlannerOverlay.tsx", "PlannerEditor.tsx", "PlannerEffects.tsx"]) {
    const source = await read(`../app/game/planner/${file}`);
    assert.doesNotMatch(source, /onStartFocus|onFocus|planner-focus|开始橙子专注|🍊 专注/, file);
  }
  assert.doesNotMatch(page, /startPlannerFocus|focusedPlannerTask|pomodoro-planner-task|pomodoros: task\.pomodoros \+ 1/);
});

test("a pat travels as a hidden signal, and two quick pats are still two messages", () => {
  const first = encodePoke(1765000000000);
  const second = encodePoke(1765000000500);
  assert.deepEqual(parseStudyMessage(first), { kind: "poke" });
  assert.notEqual(first, second);
  assert.ok(first.startsWith("\u2063OH:POKE:"), "拍一拍不会显示成聊天文字");
  assert.equal(parseStudyMessage("拍一拍")?.kind, "chat");
});

test("clicking TA's doll pats TA with a sound, an arrival rings a bell, and the notebook only scrolls itself", async () => {
  const room = await read("../app/study/StudyRoom.tsx");
  const css = await read("../app/study/study.css");
  const sounds = await read("../app/study/sounds.ts");
  assert.match(room, /className="study-doll-pat"[^>]*onClick=\{\(\) => void patPartner\(\)\}/);
  assert.match(room, /bridge\.send\(encodePoke\(at\)\)/);
  assert.match(room, /message\.kind === "poke"[\s\S]*playStudySound\("pat"\)[\s\S]*拍了拍你/);
  assert.match(room, /setPartnerArrivedAt\(Date\.now\(\)\);\s*chime\(\);/, "TA 进门响一声");
  assert.match(room, /if \(status\.inRoom\) chime\(\)/, "我进门也响一声");
  assert.match(sounds, /export function playStudySound\(kind: StudySound\)/);
  assert.match(sounds, /door: \{ src: "\/study\/sounds\/oink\.mp3"/, "进门、离开小猪哼哼");
  assert.match(sounds, /pat: \{ src: "\/study\/sounds\/meow\.mp3"/, "拍一拍小猫喵");
  assert.match(room, /if \(!partnerOnline && partnerWasOnline\.current\) \{\s*chime\(\);/, "TA 离开也响");
  assert.match(room, /bridge\.leave\(\);\s*\/\/[^\n]*\n\s*playStudySound\("door"\);/, "我离开也响");
  for (const name of ["meow.mp3", "oink.mp3"]) await access(new URL(`../public/study/sounds/${name}`, import.meta.url));
  assert.match(await read("../public/study/sounds/CREDITS.md"), /Creative Commons 0[\s\S]*oink\.mp3[\s\S]*freesound\.org\/people\/krzpia\/sounds\/510974[\s\S]*meow\.mp3[\s\S]*freesound\.org\/people\/Breviceps\/sounds\/448084/);
  assert.match(css, /\.study-doll\.patted \{ animation: study-doll-pat/);
  assert.doesNotMatch(room, /\.scrollIntoView\(/, "scrollIntoView 会把整个自习室滚走");
  assert.match(css, /\.study-sheet-layer \{[^}]*grid-template: minmax\(0, 1fr\) \/ minmax\(0, 1fr\)/);
  assert.match(css, /\.study-bubble \{[^}]*font-size: calc\(var\(--u\) \* 20\)/);
});

test("listening together: TA's click is cued early, the follower checks the time and keeps normal speed", async () => {
  const { createMusicClock, decodeMusicClock, decodeMusicSignal, encodeMusicPing, encodeMusicPong, encodeMusicSignal } = await import("../app/study/protocol.ts");
  // cue：TA 刚点、还没放起来，我先去取地址
  const cue = { type: "cue", playing: false, trackId: 42, positionMs: 0, lead: true };
  assert.deepEqual(decodeMusicSignal(encodeMusicSignal(cue)), cue);
  // 对表消息不会显示成聊天
  assert.deepEqual(parseStudyMessage(encodeMusicPing("a1")), { kind: "musicClock", clock: { type: "ping", id: "a1" } });
  assert.deepEqual(decodeMusicClock(encodeMusicPong("a1", 42, 61_250.4)), { type: "pong", id: "a1", trackId: 42, positionMs: 61_250 });
  assert.equal(decodeMusicClock("\u2063OH:MCLK:pong:a1:x:1"), null);
  // 量来回时间：不认识的回话不算；比最快那次慢很多的回话不信
  const clock = createMusicClock();
  assert.equal(clock.oneWay(), 200);
  const first = clock.ping(1000);
  assert.deepEqual(clock.pong(first, 1300), { rtt: 300, trusted: true });
  assert.equal(clock.pong(first, 1400), null, "同一次回话只算一次");
  assert.equal(clock.pong("nope", 1400), null);
  const slow = clock.ping(2000);
  assert.deepEqual(clock.pong(slow, 3200), { rtt: 1200, trusted: false });
  assert.equal(clock.oneWay(), 150);
  assert.equal(clock.pong(clock.ping(4000), 6500), null);
  const page = await read("../app/page.tsx");
  const room = await read("../app/study/StudyRoom.tsx");
  // 我换歌先发 cue；TA 那边收到 cue 只取地址
  assert.match(page, /if \(!sameTrack && origin === "me"\) studyMusicLink\.current\?\.\(\{ type: "cue"/);
  assert.match(page, /if \(signal\.type === "cue"\) \{\s*void window\.gameUpdater\?\.netease\?\.prefetch\(\[signal\.trackId\]\)/);
  // 加载花掉的时间补上
  assert.match(page, /const wantedMs = \(\) => \(positionMs \?\? 0\) \+ \(positionAt === undefined \? 0 : performance\.now\(\) - positionAt\)/);
  assert.doesNotMatch(page, /playbackRate\s*=/);
  assert.match(room, /if \(!sample\?\.trusted\) continue;/);
  assert.match(room, /!now\.buffering && now\.trackId/);
  assert.match(page, /onMusicClock=\{syncStudyMusicClock\}/);
  assert.match(room, /clock\.type === "ping"[\s\S]*?now\.playing && !now\.following[\s\S]*?encodeMusicPong/);
  assert.match(room, /settled \? 4000 : 1500/);
  assert.match(page, /musicSync\.current\.sample\(sample\.trackId, sample\.at - sample\.rtt \/ 2, offset\)/);
  assert.match(page, /\["seeked", "waiting", "playing", "emptied"\]/);
  const study = await read("../electron/study.cjs");
  assert.match(study, /const POLL_MS = 150;/);
});

test("finishing or deleting tasks becomes one short note for TA", () => {
  const t = (id, title, completedAt = null) => ({ id, title, completedAt });
  const before = [t("a", "背单词"), t("b", "刷题"), t("c", "交报告"), t("d", "旧的", "2026-12-01T10:00:00"), t("e", "跑步")];
  const after = [t("a", "背单词", "2026-12-09T10:00:00"), t("b", "刷题"), t("e", "跑步")];
  assert.deepEqual(taskEvents(before, after), [
    { type: "done", title: "背单词", count: 1 },
    { type: "remove", title: "交报告", count: 2 },
  ]);
  assert.deepEqual(taskEvents(before, before), [], "没变化不发");
  assert.deepEqual(taskEvents([t("a", "背单词", "x")], [t("a", "背单词", "y")]), [], "早就做完的不再算一次");

  for (const event of taskEvents(before, after)) {
    const raw = encodeTaskEvent(event);
    assert.ok(raw.startsWith(TASK_PREFIX));
    assert.deepEqual(parseStudyMessage(raw), { kind: "task", event });
  }
  assert.equal(describeTaskEvent({ type: "done", title: "背单词", count: 1 }), "完成了「背单词」");
  assert.equal(describeTaskEvent({ type: "remove", title: "交报告", count: 2 }), "删掉了「交报告」等 2 个任务");

  // 标题里的冒号、换行、隐藏符号都不会把信号弄乱；太长的截短
  const tricky = encodeTaskEvent({ type: "remove", title: "a:b\n⁣OH:POKE:x" + "很长".repeat(40), count: 1 });
  const parsed = parseStudyMessage(tricky);
  assert.equal(parsed.kind, "task");
  assert.ok(parsed.event.title.startsWith("a:b OH:POKE:x"));
  assert.ok(parsed.event.title.length <= 40);
  assert.equal(parseStudyMessage(`${TASK_PREFIX}done:0:x`), null);
  assert.equal(parseStudyMessage(`${TASK_PREFIX}eat:1:x`), null);
  assert.equal(parseStudyMessage(`${TASK_PREFIX}done:1:%E0%A4%A`), null);
});

test("the study room tells TA about finished or deleted tasks and logs them", async () => {
  const room = await readFile(new URL("../app/study/StudyRoom.tsx", import.meta.url), "utf8");
  assert.match(room, /message\.kind === "task"[\s\S]*setNotice\(`\$\{PARTNER\} \$\{said\}`\)[\s\S]*addLog\("partner", `（\$\{said\}）`\)/);
  assert.match(room, /taskEvents\(before, planner\.tasks\)[\s\S]*bridge\.send\(encodeTaskEvent\(event\)\)[\s\S]*addLog\("me"/);
});

test("music sync ignores jitter, confirms direction and keeps a cooldown after seeked", async () => {
  const { createMusicSync } = await import("../app/study/protocol.ts");
  const sync = createMusicSync();
  let at = 0;
  const sample = (offset, id = 42) => sync.sample(id, at += 1500, offset);
  for (const drift of [40, 1300, 70, -300, 340, -200, 150]) assert.equal(sample(drift), null);
  assert.equal(sample(320), null);
  assert.equal(sample(1600), null);
  assert.equal(sample(310), 320);
  sync.reset(at + 100);
  for (let i = 0; i < 5; i++) assert.equal(sample(-350), null);
  assert.equal(sample(-320), null);
  assert.equal(sample(-380), null);
  assert.equal(sample(-340), -340);
});

test("music sync discards measurements from before buffering, track changes and long gaps", async () => {
  const { createMusicSync } = await import("../app/study/protocol.ts");
  const sync = createMusicSync();
  for (const [id, at] of [[1, 100], [1, 1600], [2, 3100], [2, 4600], [2, 16000], [2, 17500]]) {
    assert.equal(sync.sample(id, at, 450), null);
  }
  sync.reset(18000);
  assert.equal(sync.sample(2, 17900, 450), null);
  assert.equal(sync.sample(2, 19500, 450), null);
  assert.equal(sync.sample(2, 21000, 450), null);
  assert.equal(sync.sample(2, 22500, 450), 450);
});
