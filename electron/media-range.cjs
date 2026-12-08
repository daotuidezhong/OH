// 本地歌曲（berry://game/music/...）按 Range 分段返回，播放器才能拖进度——
// 自习室里跟着 TA 从第几秒开始放、播放地址刷新后接着放，都要靠它。
const fs = require("node:fs");
const path = require("node:path");
const { Readable } = require("node:stream");

const AUDIO_TYPES = { ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg", ".wav": "audio/wav" };

function isAudioFile(file) {
  return Object.hasOwn(AUDIO_TYPES, path.extname(file).toLowerCase());
}

/** "bytes=start-end" → { start, end }（含 end）；不合法或越界返回 null，没有 Range 返回 undefined。 */
function parseRange(header, size) {
  if (!header) return undefined;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return null;
  let start;
  let end;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (suffix === 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start >= size || start > end) return null;
  return { start, end };
}

function serveAudio(file, rangeHeader) {
  const size = fs.statSync(file).size;
  const headers = { "Content-Type": AUDIO_TYPES[path.extname(file).toLowerCase()], "Accept-Ranges": "bytes" };
  const range = parseRange(rangeHeader, size);
  if (range === null) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
  if (range === undefined) {
    return new Response(Readable.toWeb(fs.createReadStream(file)), { status: 200, headers: { ...headers, "Content-Length": String(size) } });
  }
  const { start, end } = range;
  return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })), {
    status: 206,
    headers: { ...headers, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${size}` },
  });
}

module.exports = { isAudioFile, parseRange, serveAudio };
