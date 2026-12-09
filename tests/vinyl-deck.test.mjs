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
const music = { canPlayTrack: (item) => Boolean(item.playbackUrl || item.neteaseAccount) };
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
  assert.match(html, /class="deck-arm on"/);
  assert.match(html, /NOW SPINNING/);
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

test("after a NetEase login the default records play through the account too", () => {
  const page = readFileSync(fileURLToPath(new URL("../app/page.tsx", import.meta.url)), "utf8");
  const shelf = readFileSync(fileURLToPath(new URL("../app/game/NeteaseShelf.tsx", import.meta.url)), "utf8");
  assert.match(page, /neteaseSignedIn && defaultPlaylist[\s\S]*track\.playbackUrl \? track : \{ \.\.\.track, neteaseAccount: true \}/);
  assert.match(page, /const playlist = accountPlaylist \?\? defaultShelf;/);
  assert.match(page, /onAccount=\{setNeteaseSignedIn\}/);
  assert.match(shelf, /onAccount\?\.\(Boolean\(nickname\)\)/);
});
