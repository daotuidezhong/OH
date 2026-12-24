import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// 黑胶唱片机界面：左边唱片机、右边唱片架。服务端渲染一次，检查画面上该有的东西。
const require = createRequire(import.meta.url);
const file = fileURLToPath(new URL("../app/game/VinylDeck.tsx", import.meta.url));
const source = ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const compiled = { exports: {} };
// VinylDeck 只从 ./music 拿 canPlayTrack，这里照着同一个规则给一份
const music = { canPlayTrack: (item) => Boolean(item.playbackUrl || item.neteaseAccount), PLAY_MODES: [{ mode: "order", label: "顺序播放" }, { mode: "loop", label: "列表循环" }, { mode: "single", label: "单曲循环" }, { mode: "shuffle", label: "随机播放" }] };
new Function("require", "module", "exports", source)((name) => (name === "./music" ? music : name.startsWith(".") ? {} : require(name)), compiled, compiled.exports);
const { default: VinylDeck, formatClock } = compiled.exports;

const track = (id, name, playable = true) => ({ id, name, artist: `歌手 ${id}`, duration: 166_000, cover: `https://example.test/${id}.jpg`, playbackUrl: playable ? `/music/tracks/${id}.mp3` : null, playbackCode: null, playbackFee: null });
const playlist = { id: "1", name: "Deep Focus Mode", trackCount: 3, tracks: [track(1, "Beauté"), track(2, "会员歌", false), track(3, "Epilogue")] };
const render = (props = {}) => renderToStaticMarkup(React.createElement(VinylDeck, {
  playlist, currentTrack: null, isPlaying: false, volume: 0.7, audioRef: { current: null }, together: false,
  onPlay() {}, onToggle() {}, onSkip() {}, onSeek() {}, onVolume() {}, ...props,
}));

test("formats song times as m:ss", () => {
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(166.4), "2:46");
  assert.equal(formatClock(NaN), "0:00");
});

test("the shelf lists only playable records by default, with a switch to show all", () => {
  const html = render();
  assert.match(html, /能放的 <i>2<\/i>/);
  assert.match(html, /全部 <i>3<\/i>/);
  assert.match(html, /Beauté/);
  assert.match(html, /Epilogue/);
  assert.doesNotMatch(html, /会员歌/, "放不了的歌默认不列出来");
  assert.match(html, /2:46/);
  assert.match(html, /挑一张唱片吧/);
});

test("while a record plays, the arm is down, the label spins and the row shows the equalizer", () => {
  const html = render({ currentTrack: playlist.tracks[0], isPlaying: true, together: true });
  assert.match(html, /class="vinyl-deck is-playing"/);
  assert.match(html, /class="deck-record current playing"/);
  assert.match(html, /class="deck-tonearm on"/, "放歌时唱臂落下");
  assert.match(html, /class="deck-status on"><i aria-hidden="true"><\/i>正在播放/);
  assert.match(html, /class="crate-row current playing"[\s\S]*crate-eq/);
  assert.match(html, /和 TA 一起听/);
  assert.match(html, /aria-label="暂停"/);
  assert.match(html, /aria-label="播放进度"/);
});

test("the page hands seeking to the player and shares the new spot with TA", () => {
  const page = readFileSync(fileURLToPath(new URL("../app/page.tsx", import.meta.url)), "utf8");
  assert.match(page, /<VinylDeck[\s\S]*together=\{studyOpen && studyTogether\}[\s\S]*onSeek=\{seekTrack\}/);
  assert.match(page, /function seekTrack\(seconds: number\) \{[\s\S]*audio\.currentTime = Math\.max\(0, seconds\);[\s\S]*studyMusicLink\.current\?\.\(\{ type: "play", playing: true, trackId: currentTrack\.id, positionMs: audio\.currentTime \* 1000 \}\)/);
});

test("asks NetEase for small covers sized to where they are shown", () => {
  const { coverAt } = compiled.exports;
  assert.equal(coverAt("https://p1.music.126.net/a/b.jpg", 96), "https://p1.music.126.net/a/b.jpg?param=96y96");
  assert.equal(coverAt("https://p1.music.126.net/a/b.jpg?x=1", 300), "https://p1.music.126.net/a/b.jpg?x=1&param=300y300");
  assert.equal(coverAt("https://p1.music.126.net/a/b.jpg?param=40y40", 96), "https://p1.music.126.net/a/b.jpg?param=40y40");
  assert.equal(coverAt("https://example.test/1.jpg", 96), "https://example.test/1.jpg");
  assert.equal(coverAt("", 96), "");
});

test("a long playlist draws its first rows at once and the rest while scrolling", () => {
  const many = Array.from({ length: 1000 }, (_, index) => track(index + 1, `歌 ${index + 1}`));
  const big = { ...playlist, trackCount: many.length, tracks: many };
  const html = render({ playlist: big });
  assert.equal((html.match(/class="crate-row/g) ?? []).length, 150);
  assert.match(html, /全部 <i>1000<\/i>/);
  // 正在放第 600 首：至少画到它后面一点，好让列表滚到它那里
  const playing = render({ playlist: big, currentTrack: many[599], isPlaying: true });
  assert.equal((playing.match(/class="crate-row/g) ?? []).length, 619);
  assert.match(playing, />600<\/span>|crate-eq/);
});

// 主界面左上角的“正在播放”小牌子
const nowFile = fileURLToPath(new URL("../app/game/NowPlaying.tsx", import.meta.url));
const nowSource = ts.transpileModule(readFileSync(nowFile, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const nowCompiled = { exports: {} };
new Function("require", "module", "exports", nowSource)((name) => (name === "./VinylDeck" ? compiled.exports : require(name)), nowCompiled, nowCompiled.exports);
const NowPlaying = nowCompiled.exports.default;

test("outside the study room the main screen shows what is playing, with pause and skip", () => {
  const props = { track: { ...playlist.tracks[0], cover: "https://p1.music.126.net/c.jpg" }, loading: false, audioRef: { current: null }, onToggle() {}, onSkip() {}, onOpen() {}, onStop() {} };
  const playingHtml = renderToStaticMarkup(React.createElement(NowPlaying, { ...props, isPlaying: true }));
  assert.match(playingHtml, /class="now-playing is-playing"/);
  assert.match(playingHtml, /正在播放/);
  assert.match(playingHtml, /Beauté/);
  assert.match(playingHtml, /歌手 1/);
  assert.match(playingHtml, /aria-label="暂停"/);
  assert.match(playingHtml, /aria-label="上一首"[\s\S]*aria-label="下一首"/);
  assert.match(playingHtml, /c\.jpg\?param=96y96/);
  const paused = renderToStaticMarkup(React.createElement(NowPlaying, { ...props, isPlaying: false }));
  assert.match(paused, /class="now-playing"/);
  assert.match(paused, /已暂停/);
  assert.match(paused, /aria-label="播放"/);

  const page = readFileSync(fileURLToPath(new URL("../app/page.tsx", import.meta.url)), "utf8");
  assert.match(page, /\{currentTrack && !studyOpen && !globeOpen && overlay !== "music" && <NowPlaying[\s\S]*onToggle=\{togglePlayback\}[\s\S]*onOpen=\{\(\) => openOverlay\("music"\)\}[\s\S]*onStop=\{stopVinyl\}/);
});

test("the deck shows the play mode and the page remembers it", () => {
  const html = render({ playMode: "shuffle", onPlayMode() {} });
  assert.match(html, /class="deck-mode"[^>]*aria-label="播放方式：随机播放，点一下切换"/);
  assert.match(html, /<span>随机播放<\/span>/, "读屏和悬停能读到当前方式");
  const page = readFileSync(fileURLToPath(new URL("../app/page.tsx", import.meta.url)), "utf8");
  assert.match(page, /playMode=\{playMode\}\s*onPlayMode=\{changePlayMode\}/);
  assert.match(page, /if \(!skipTrack\(1, true\)\) restoreBackgroundMusic\(\);/);
  assert.match(page, /localStorage\.setItem\(PLAY_MODE_KEY, next\)/);
});
