// 水晶球书架上那本日记：两个人各写各的，合成同一本。
// 每支“笔”（一台电脑上的一本）只往自己的记录后面添，从不改动别人的，所以谁先谁后、断线多久，补齐以后两边都一样。
// 消息走自习室那套同步通道，只是另开一间房；内容用两边临时换的钥匙加密，中转的服务器只看到乱码。
import { readListen, type ListenFrame } from "./listen.ts";
import { isStudyConfig, MUSIC_CLOCK_PREFIX, type StudyConfig } from "./protocol.ts";

const CONTROL = "⁣";
export const DIARY_PREFIX = `${CONTROL}OH:BOOK:`;
/** 以 berry- 开头，才会跟着 OH 的存档一起落盘、备份 */
export const DIARY_STORAGE_KEY = "berry-globe-diary";
export const DIARY_LINE_MAX = 300;
const LOG_MAX = 20_000;
const PENS_MAX = 40;
/** 一条消息最多 2000 字，加密后还要变长 */
const CHUNK_BYTES = 1000;
const PEN = /^[a-z0-9]{8}$/;
/** 手写的一句：每一笔是一串坐标（水晶球里的 magic.js 编的），笔与笔之间用点隔开；太长就拆成几条接着存 */
const STROKE = /^[A-Za-z0-9_-]{5,600}$/;
const HAND_PART = 900;
export const DIARY_HAND_MAX = 10_000;
/** 正在写的几笔，一条消息装得下的长度 */
export const DIARY_HAND_LIVE_MAX = 1200;
const STROKES_MAX = 2000;

export type DiaryRecord = { at: number; text: string } | { at: number; hand: string; more?: 1 } | { at: number; erase: string } | { at: number; read: string };
export type DiaryPen = { mine: boolean; log: DiaryRecord[] };
export type DiaryBook = { pen: string; pens: Record<string, DiaryPen> };
export type DiaryShelf = { v: 1; books: Record<string, DiaryBook> };
/** 墨水颜色跟着座位走：房主蓝、成员红，两台电脑上看到的一样 */
export type DiaryInk = "a" | "b";
export type DiaryLine = { id: string; ink: DiaryInk; mine: boolean; at: number; text: string; hand?: string; /** 对方翻开书看过了 */ read?: true };
type Have = [pen: string, count: number, own: 0 | 1][];

export function randomPen() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (value) => (value % 36).toString(36)).join("");
}

export function cleanDiaryText(value: unknown) {
  if (typeof value !== "string") return "";
  return Array.from(value.replace(/[\u0000-\u001f\u007f\u2028\u2029\u2063\u202a-\u202e\u2066-\u2069]+/g, " ")).slice(0, DIARY_LINE_MAX).join("").trim();
}

const LINE_ID = /^[a-z0-9]{8}-\d{1,6}$/;

const strokesOf = (value: unknown, max: number) => {
  if (typeof value !== "string" || !value || value.length > max) return null;
  const strokes = value.split(".");
  return strokes.every((stroke) => STROKE.test(stroke)) ? strokes : null;
};

function readRecord(value: unknown): DiaryRecord | null {
  if (!value || typeof value !== "object") return null;
  const { at, text, hand, more, erase, read } = value as { read?: unknown; at?: unknown; text?: unknown; hand?: unknown; more?: unknown; erase?: unknown };
  if (typeof at !== "number" || !Number.isFinite(at) || at < 0 || at > 8e15) return null;
  if (typeof erase === "string") return LINE_ID.test(erase) ? { at, erase } : null;
  if (typeof read === "string") return LINE_ID.test(read) ? { at, read } : null;
  if (hand !== undefined) return strokesOf(hand, HAND_PART + 100) ? { at, hand: hand as string, ...(more === 1 ? { more: 1 as const } : {}) } : null;
  const clean = cleanDiaryText(text);
  return clean ? { at, text: clean } : null;
}

export function normalizeBook(value: unknown, makePen: () => string = randomPen): DiaryBook {
  const source = value && typeof value === "object" ? value as { pen?: unknown; pens?: unknown } : {};
  const pens: Record<string, DiaryPen> = {};
  if (source.pens && typeof source.pens === "object") {
    for (const [id, pen] of Object.entries(source.pens as Record<string, { mine?: unknown; log?: unknown }>).slice(0, PENS_MAX)) {
      if (!PEN.test(id) || !pen || !Array.isArray(pen.log)) continue;
      const log: DiaryRecord[] = [];
      // 坏掉的一条之后不能再接，否则编号会错位
      for (const item of pen.log.slice(0, LOG_MAX)) { const record = readRecord(item); if (!record) break; log.push(record); }
      pens[id] = { mine: pen.mine === true, log };
    }
  }
  const pen = typeof source.pen === "string" && pens[source.pen]?.mine ? source.pen : makePen();
  if (!pens[pen]) pens[pen] = { mine: true, log: [] };
  return { pen, pens };
}

export function readShelf(raw: string | null): DiaryShelf {
  try {
    const value = JSON.parse(raw ?? "null") as { books?: unknown } | null;
    const books: Record<string, DiaryBook> = {};
    if (value?.books && typeof value.books === "object") for (const [code, book] of Object.entries(value.books)) if (/^(solo|[2-9A-Z]{6})$/.test(code)) books[code] = normalizeBook(book);
    return { v: 1, books };
  } catch {
    return { v: 1, books: {} };
  }
}

/** 每个配对码一本；没配对时写在 solo 那本里，之后配了对也不会自己跑到对方那边 */
export function shelfCode(config: StudyConfig | null) {
  return isStudyConfig(config) ? config.code : "solo";
}

function append(book: DiaryBook, record: DiaryRecord): DiaryBook {
  const pen = book.pens[book.pen];
  if (pen.log.length >= LOG_MAX) return book;
  return { ...book, pens: { ...book.pens, [book.pen]: { ...pen, log: [...pen.log, record] } } };
}

export function writeLine(book: DiaryBook, text: string, now: number): DiaryBook {
  const clean = cleanDiaryText(text);
  return clean ? append(book, { at: now, text: clean }) : book;
}

/** 手写的一句。parts：拆成了几条 */
export function writeHand(book: DiaryBook, hand: string, now: number): { book: DiaryBook; parts: number } {
  const strokes = strokesOf(hand, DIARY_HAND_MAX);
  if (!strokes) return { book, parts: 0 };
  const parts: string[] = [];
  for (const stroke of strokes) {
    const last = parts.length - 1;
    if (last >= 0 && parts[last].length + stroke.length < HAND_PART) parts[last] += `.${stroke}`;
    else parts.push(stroke);
  }
  if (book.pens[book.pen].log.length + parts.length > LOG_MAX) return { book, parts: 0 };
  return { book: parts.reduce((next, part, i) => append(next, { at: now, hand: part, ...(i < parts.length - 1 ? { more: 1 as const } : {}) }), book), parts: parts.length };
}

/** 只能擦自己写的 */
export function eraseLine(book: DiaryBook, id: string, now: number): DiaryBook {
  const [pen, index] = id.split("-");
  const record = book.pens[pen]?.mine ? book.pens[pen].log[Number(index)] : undefined;
  return record && ("text" in record || "hand" in record) ? append(book, { at: now, erase: id }) : book;
}

/** 看过对方写的哪几句：记下来，对方那边的字才沉进纸里 */
export function readLines(book: DiaryBook, ids: string[], now: number): { book: DiaryBook; count: number } {
  const fresh = new Set(diaryLines(book, "a").filter((line) => !line.mine && !line.read && ids.includes(line.id)).map((line) => line.id));
  if (book.pens[book.pen].log.length + fresh.size > LOG_MAX) return { book, count: 0 };
  return { book: [...fresh].reduce((next, read) => append(next, { at: now, read }), book), count: fresh.size };
}

export function diaryLines(book: DiaryBook, ink: DiaryInk): DiaryLine[] {
  const erased = new Set<string>();
  const read = new Set<string>();
  for (const pen of Object.values(book.pens)) for (const record of pen.log) if ("read" in record && book.pens[record.read.split("-")[0]]?.mine === !pen.mine) read.add(record.read);
  for (const pen of Object.values(book.pens)) for (const record of pen.log) if ("erase" in record && book.pens[record.erase.split("-")[0]]?.mine === pen.mine) erased.add(record.erase);
  const lines: DiaryLine[] = [];
  for (const [id, pen] of Object.entries(book.pens)) {
    const who = { ink: pen.mine ? ink : ink === "a" ? "b" as const : "a" as const, mine: pen.mine };
    for (let index = 0; index < pen.log.length; index += 1) {
      const record = pen.log[index];
      const key = `${id}-${index}`;
      const seen = read.has(key) ? { read: true as const } : {};
      if ("text" in record) { if (!erased.has(key)) lines.push({ id: key, ...who, at: record.at, text: record.text, ...seen }); continue; }
      if (!("hand" in record)) continue;
      // 拆开存的手写：几条都到齐了才算一句
      let hand = record.hand;
      let part: DiaryRecord = record;
      while ("hand" in part && part.more) {
        const next: DiaryRecord | undefined = pen.log[index + 1];
        if (!next || !("hand" in next)) break;
        hand += `.${next.hand}`;
        part = next;
        index += 1;
      }
      if (!("hand" in part && part.more) && !erased.has(key)) lines.push({ id: key, ...who, at: record.at, text: "", hand, ...seen });
    }
  }
  return lines.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
}

export function diaryHave(book: DiaryBook): Have {
  return Object.entries(book.pens).filter(([, pen]) => pen.log.length).map(([id, pen]) => [id, pen.log.length, pen.mine ? 1 : 0]);
}

/** 一起做的菜做到哪了：第几轮、拿菜洗菜／打蛋／切菜各到第几个 1/50 秒、正在做哪一样（0 没在做，4 是炒菜）、刀在案板上的位置（0–600）、食材单子的校验数、
 *  灶台的钟走到第几个 1/20 秒、最后一位留着不用（以前是锅铲的位置，现在是 0） */
export type GlobeCook = [round: number, wash: number, eggs: number, cut: number, busy: number, knife: number, picks: number, stove: number, spatula: number];
const COOK_MAX: GlobeCook = [9999, 20000, 20000, 20000, 4, 800, 996, 46655, 3361];
/** 这一轮拿了哪些食材、每一刀切在哪：第几轮;每份食材一个字;每份食材的刀口，两个字一刀；~ 后面是半路丢掉的（第几份食材，e 是鸡蛋，p 是盘子端走了）；竖线后面是灶台上做过的每件事，一个字说做了什么，三个字说什么时候 */
const COOK_LOG = /^\d{1,4};[0-9a-z]{0,9}(;([0-9a-z]{2}){0,60}){0,6}(~[0-5ep]{1,8})?(\|([0-9a-z]{4}){1,200})?$/;
export const readCook = (value: unknown) => (typeof value === "string" && value.length <= 1340 && COOK_LOG.test(value) ? value : null);
/** 做好留着的菜：v 是第几次挪动，l 是每盘的“第几轮:在哪:吃了几口”（0 灶边，1、2 小餐车上下层，3、4 端在 a、b 手里，5–8 餐桌上；没吃过就不写，99 是吃光了），s 是其中一盘的做法，照着能原样摆出来 */
export type GlobeDish = { v: number; l: string; s: string };
const DISH_LIST = /^(\d{1,4}:[0-8](:\d{1,2})?(,\d{1,4}:[0-8](:\d{1,2})?){0,8})?$/;
export function readDish(value: unknown): GlobeDish | null {
  if (!value || typeof value !== "object") return null;
  const { v, l, s } = value as Record<string, unknown>;
  if (!Number.isSafeInteger(v) || Number(v) < 0 || typeof l !== "string" || !DISH_LIST.test(l) || (s !== "" && readCook(s) === null)) return null;
  return { v: Number(v), l, s: s as string };
}

/** 在水晶球小屋里的位置：x、z 是毫米，y、p 是朝向和抬头（1/50 弧度），s 是坐在第几个座位（0 没坐），b 是在看日记；
 *  e 是在做什么（1 骑木马、2 摇得很快、3 6 7 8 跳兔子舞、科目三、小鸡舞、华尔兹，5 抱一抱），n 是扔过第几个雪球，
 *  c 是一起做的菜做到哪了。后三样没有就不带，旧版本收到会忽略 */
export type GlobeSpot = { x: number; z: number; y: number; p: number; s: number; b: 0 | 1; e?: number; n?: number; c?: GlobeCook };

/** 走得出小屋和院子的、不是数字的，都不算 */
export function readSpot(value: unknown): GlobeSpot | null {
  if (!value || typeof value !== "object") return null;
  const { x, z, y, p, s, b, e, n, c } = value as Record<string, unknown>;
  const within = (item: unknown, low: number, high: number): item is number => Number.isSafeInteger(item) && Number(item) >= low && Number(item) <= high;
  if (!within(x, -1600, 1600) || !within(z, -1600, 1700) || !within(y, 0, 314) || !within(p, -80, 80) || !within(s, 0, 4)) return null;
  const cook = Array.isArray(c) && c.length === COOK_MAX.length && c[0] !== 0 && COOK_MAX.every((most, index) => within(c[index], 0, most));
  return { x, z, y, p, s, b: b === 1 ? 1 : 0, ...(within(e, 1, 9) ? { e } : {}), ...(within(n, 1, 999) ? { n } : {}), ...(cook ? { c: [...c] as GlobeCook } : {}) };
}

export type DiaryFrame =
  | { t: "have"; p: Have }
  | { t: "log"; pen: string; own: 0 | 1; from: number; e: DiaryRecord[] }
  /** 正在写、还没落笔成句的字；o：日记本是不是翻开着 */
  | { t: "pen"; x: string; o: 0 | 1 }
  /** 正在手写的笔画：从第 f 笔起是 s，一共 c 笔（撤掉一笔时 c 变小） */
  | { t: "ink"; f: number; c: number; s: string }
  /** 在小屋里的位置；a 是 null：没走进小屋 */
  | { t: "at"; a: GlobeSpot | null }
  /** 一起做的菜：选了什么、切了哪几刀 */
  | { t: "cook"; s: string }
  /** 做好留着的菜，一条说一盘 */
  | ({ t: "dish" } & GlobeDish)
  /** 一起听 */
  | ListenFrame;

/** 正在手写的几笔合不合规矩 */
export function readHand(from: unknown, count: unknown, strokes: unknown) {
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(count) || Number(from) < 0 || Number(count) < 0 || Number(count) > STROKES_MAX) return null;
  if (strokes === "") return { from: Number(from), count: Number(count), strokes: "" };
  const list = strokesOf(strokes, DIARY_HAND_LIVE_MAX);
  return list && Number(from) + list.length <= Number(count) ? { from: Number(from), count: Number(count), strokes: strokes as string } : null;
}

const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

/** 对方缺哪些就补哪些，切成一条条放得下的消息 */
export function missingLogs(book: DiaryBook, theirs: Have): DiaryFrame[] {
  const have = new Map(theirs.map(([pen, count]) => [pen, count]));
  const frames: DiaryFrame[] = [];
  for (const [id, pen] of Object.entries(book.pens)) {
    let from = have.get(id) ?? 0;
    while (from < pen.log.length) {
      const e: DiaryRecord[] = [];
      let size = 0;
      while (from + e.length < pen.log.length) {
        const next = pen.log[from + e.length];
        size += bytes(next) + 1;
        if (e.length && size > CHUNK_BYTES) break;
        e.push(next);
      }
      frames.push({ t: "log", pen: id, own: pen.mine ? 1 : 0, from, e });
      from += e.length;
    }
  }
  return frames;
}

/** 接上对方送来的几条。gap：中间漏了，要请对方从头补 */
export function mergeLog(book: DiaryBook, frame: Extract<DiaryFrame, { t: "log" }>): { book: DiaryBook; changed: boolean; gap: boolean } {
  const same = { book, changed: false, gap: false };
  if (frame.pen === book.pen) return same; // 正在用的这支笔只有自己能写
  const pen = book.pens[frame.pen] ?? { mine: frame.own === 0, log: [] };
  if (!book.pens[frame.pen] && Object.keys(book.pens).length >= PENS_MAX) return same;
  if (frame.from > pen.log.length) return { ...same, gap: true };
  const fresh = frame.e.slice(pen.log.length - frame.from).slice(0, LOG_MAX - pen.log.length);
  if (!fresh.length) return same;
  return { book: { ...book, pens: { ...book.pens, [frame.pen]: { ...pen, log: [...pen.log, ...fresh] } } }, changed: true, gap: false };
}

export function readFrame(raw: string): DiaryFrame | null {
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    if (value.t === "pen" && typeof value.x === "string") return { t: "pen", x: Array.from(value.x.replace(/[\u0000-\u001f\u2063]+/g, " ")).slice(0, DIARY_LINE_MAX).join(""), o: value.o === 1 ? 1 : 0 };
    if (value.t === "ink") { const hand = readHand(value.f, value.c, value.s); return hand && { t: "ink", f: hand.from, c: hand.count, s: hand.strokes }; }
    if (value.t === "at") { const spot = readSpot(value.a); return spot || value.a === null ? { t: "at", a: spot } : null; }
    if (value.t === "dish") { const dish = readDish(value); return dish && { t: "dish", ...dish }; }
    if (value.t === "cook") { const s = readCook(value.s); return s === null ? null : { t: "cook", s }; }
    if (value.t === "music" || value.t === "tune") return readListen(value);
    if (value.t === "have" && Array.isArray(value.p)) {
      const p = value.p.filter((item): item is [string, number, 0 | 1] => Array.isArray(item) && PEN.test(String(item[0])) && Number.isSafeInteger(item[1]) && item[1] >= 0);
      return { t: "have", p: p.slice(0, PENS_MAX) };
    }
    if (value.t === "log" && typeof value.pen === "string" && PEN.test(value.pen) && Number.isSafeInteger(value.from) && Number(value.from) >= 0 && Array.isArray(value.e)) {
      const e = value.e.map(readRecord);
      if (!e.length || e.some((record) => !record)) return null;
      return { t: "log", pen: value.pen, own: value.own === 1 ? 1 : 0, from: Number(value.from), e: e as DiaryRecord[] };
    }
  } catch { /* 不是我们的消息 */ }
  return null;
}

const toBase64 = (data: Uint8Array) => btoa(Array.from(data, (value) => String.fromCharCode(value)).join(""));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (value) => value.charCodeAt(0));

export const DIARY_HELLO_MS = 3000;
export const DIARY_TIMEOUT_MS = 11_000;
const HAVE_EVERY_MS = 15_000;
const PEN_EVERY_MS = 160;
/** 走动时多久报一次位置；站着不动时隔几秒重报一次，漏了也能补上 */
const SPOT_EVERY_MS = 200;
const SPOT_AGAIN_MS = 3000;
/** 切菜的刀口隔几秒重报一次 */
const COOK_AGAIN_MS = 5000;
/** 通道一次收不下太多条：补旧句子时分批送，对方收完一批再要下一批 */
const LOGS_AT_ONCE = 8;
const ASK_AGAIN_MS = 500;

type LinkOptions = {
  send: (text: string) => void;
  book: () => DiaryBook;
  /** 收到对方的句子，合进来 */
  onBook: (book: DiaryBook) => void;
  /** 对方正在写的字、日记本开没开 */
  onPen: (text: string, open: boolean) => void;
  /** 对方正在手写的笔画 */
  onHand?: (from: number, count: number, strokes: string) => void;
  /** 对方走到哪了；null：不在小屋里 */
  onSpot?: (spot: GlobeSpot | null) => void;
  /** 对方选了什么食材、切了哪几刀 */
  onCook?: (log: string) => void;
  onDish?: (dish: GlobeDish) => void;
  /** 对方那边唱片机的动静 */
  onListen?: (frame: ListenFrame) => void;
  /** 对方连上了（重新进来也算一次） */
  onPeer?: () => void;
  /** 对方不在了 */
  onGone?: () => void;
  now?: () => number;
};

/** 两台电脑之间的那条线：互报家门、换钥匙、补齐缺的句子、实时送正在写的字 */
export function createDiaryLink({ send, book, onBook, onPen, onHand, onSpot, onCook, onDish, onListen, onPeer, onGone, now = Date.now }: LinkOptions) {
  const me = randomPen();
  const keys = crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
  const hello = keys.then(async (pair) => toBase64(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey))));
  let peer: { id: string; key: CryptoKey; seenAt: number; got: Set<number>; top: number; penTop: number; spotTop: number; cookTop: number; listenTop: number } | null = null;
  /** 比招呼先到的密文：等招呼到了再拆 */
  let early: string[] = [];
  let helloAt = -Infinity;
  let haveAt = -Infinity;
  let penAt = -Infinity;
  let theirs: Have = [];
  let sent = 0;
  let draft = "";
  let open = false;
  let penDirty = false;
  let spot: GlobeSpot | null = null;
  let spotAt = -Infinity;
  let spotDirty = false;
  let cook = "";
  let cookAt = -Infinity;
  let dishes: { v: number; l: string; s: string[] } | null = null;
  let dishAt = -Infinity;
  let closed = false;
  // 收和发各排各的队，先后次序不乱
  let outbox = Promise.resolve();
  let inbox = Promise.resolve();

  /** 自己这支笔的最后几条 */
  const sendLast = (current: DiaryBook, count: number) => {
    const pen = current.pens[current.pen];
    for (const frame of missingLogs({ pen: current.pen, pens: { [current.pen]: pen } }, [[current.pen, Math.max(0, pen.log.length - count), 1]])) post(frame);
  };
  const sayHello = () => {
    helloAt = now();
    void hello.then((key) => { if (!closed) send(`${DIARY_PREFIX}H${JSON.stringify({ s: me, k: key, r: peer?.id ?? "" })}`); });
  };
  const post = (frame: DiaryFrame) => {
    const target = peer;
    if (!target) return;
    outbox = outbox.then(async () => {
      if (closed) return;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, target.key, new TextEncoder().encode(JSON.stringify({ ...frame, n: ++sent }))));
      const packed = new Uint8Array(12 + body.length);
      packed.set(iv);
      packed.set(body, 12);
      send(`${DIARY_PREFIX}E${me}${toBase64(packed)}`);
    }).catch(() => undefined);
  };
  const sendHave = () => { haveAt = now(); post({ t: "have", p: diaryHave(book()) }); };
  /** 对方手里还有我没拿到的 */
  const behind = () => { const { pens } = book(); return theirs.some(([id, size]) => id !== book().pen && size > (pens[id]?.log.length ?? 0)); };
  const sendPen = () => { penAt = now(); penDirty = false; post({ t: "pen", x: draft, o: open ? 1 : 0 }); };

  const sendSpot = () => { spotAt = now(); spotDirty = false; post({ t: "at", a: spot }); };
  const sendCook = () => { cookAt = now(); if (cook) post({ t: "cook", s: cook }); };
  /** 做法没变（只是挪了地方、吃了一口）就只说摆放，不把每盘的做法都重发一遍；隔几秒那次照样全发 */
  const sendDishes = (moved = false) => {
    if (moved && dishes) { post({ t: "dish", v: dishes.v, l: dishes.l, s: "" }); return; }
    dishAt = now();
    if (dishes) for (const s of dishes.s.length ? dishes.s : [""]) post({ t: "dish", v: dishes.v, l: dishes.l, s });
  };
  /** 对方不在了 */
  const gone = () => { peer = null; onPen("", false); onSpot?.(null); onGone?.(); };

  const receive = async (raw: string) => {
    if (raw[0] === "H") {
      const { s, k, r } = JSON.parse(raw.slice(1)) as { s?: unknown; k?: unknown; r?: unknown };
      if (typeof s !== "string" || !PEN.test(s) || s === me || typeof k !== "string") return;
      if (peer?.id !== s) {
        const theirKey = await crypto.subtle.importKey("raw", fromBase64(k), { name: "ECDH", namedCurve: "P-256" }, false, []);
        const key = await crypto.subtle.deriveKey({ name: "ECDH", public: theirKey }, (await keys).privateKey, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
        peer = { id: s, key, seenAt: now(), got: new Set(), top: 0, penTop: 0, spotTop: 0, cookTop: 0, listenTop: 0 };
        theirs = [];
        onPen("", false);
        onSpot?.(null);
        sayHello();
        sendHave();
        sendPen();
        // 切了几刀要比做到哪了先到，不然对方画面上菜已经倒进碗里，才知道有这几刀
        sendCook();
        sendSpot();
        sendDishes();
        onPeer?.();
      } else peer.seenAt = now();
      // 对方还不认得我（刚进来，或者漏收了我的招呼）：再报一次
      if (r !== me && now() - helloAt > 500) sayHello();
      const waiting = early.filter((item) => item.slice(1, 9) === s);
      early = [];
      for (const item of waiting) await receive(item).catch(() => undefined);
      return;
    }
    if (raw[0] !== "E") return;
    if (raw.slice(1, 9) !== peer?.id) { early = [...early, raw].slice(-12); return; }
    const from = peer;
    const packed = fromBase64(raw.slice(9));
    const text = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: packed.subarray(0, 12) }, from.key, packed.subarray(12)));
    const count = Number((JSON.parse(text) as { n?: unknown }).n);
    // 通道会把几乎同时发的几条打乱次序：晚到的照收，只挡重复的和太旧的
    if (!Number.isSafeInteger(count) || count <= from.top - 200 || from.got.has(count)) return;
    from.got.add(count);
    from.got.delete(count - 400);
    from.top = Math.max(from.top, count);
    from.seenAt = now();
    const frame = readFrame(text);
    if (!frame) return;
    if (frame.t === "have") {
      theirs = frame.p;
      for (const item of missingLogs(book(), frame.p).slice(0, LOGS_AT_ONCE)) post(item);
    } else if (frame.t === "log") {
      const merged = mergeLog(book(), frame);
      const end = frame.from + frame.e.length;
      if (merged.gap) theirs = [...theirs.filter(([id]) => id !== frame.pen), [frame.pen, end, frame.own]];
      if (frame.own) from.penTop = Math.max(from.penTop, count); // 这句已经写完，晚到的草稿不再显示
      if (merged.changed) onBook(merged.book);
    } else if (frame.t === "at") {
      if (count > from.spotTop) { from.spotTop = count; onSpot?.(frame.a); }
    } else if (frame.t === "cook") {
      if (count > from.cookTop) { from.cookTop = count; onCook?.(frame.s); }
    } else if (frame.t === "dish") {
      onDish?.({ v: frame.v, l: frame.l, s: frame.s }); // 先后由 v 说了算
    } else if (frame.t === "music" || frame.t === "tune") {
      // 问答对表的不分先后；放、停、换唱片只认最新的
      if (frame.t === "music" && frame.m.startsWith(MUSIC_CLOCK_PREFIX)) onListen?.(frame);
      else if (count > from.listenTop) { from.listenTop = count; onListen?.(frame); }
    } else if (count > from.penTop) {
      from.penTop = count;
      if (frame.t === "ink") onHand?.(frame.f, frame.c, frame.s);
      else onPen(frame.x, frame.o === 1);
    }
  };

  return {
    handle(message: string) {
      if (!message.startsWith(DIARY_PREFIX)) return false;
      const raw = message.slice(DIARY_PREFIX.length);
      inbox = inbox.then(() => (closed ? undefined : receive(raw))).catch(() => undefined);
      return true;
    },
    /** 每隔一小会儿叫一次（在房间里的时候） */
    tick() {
      if (closed) return;
      const time = now();
      if (time - helloAt >= DIARY_HELLO_MS) sayHello();
      if (!peer) return;
      if (time - peer.seenAt > DIARY_TIMEOUT_MS) { gone(); return; }
      if (time - haveAt >= (behind() ? ASK_AGAIN_MS : HAVE_EVERY_MS)) sendHave();
      // 正在写的字隔几秒重发一遍，漏了一条也能补上
      if (penDirty ? time - penAt >= PEN_EVERY_MS : (draft || open) && time - penAt >= 4000) sendPen();
      if (time - spotAt >= (spotDirty ? SPOT_EVERY_MS : SPOT_AGAIN_MS)) sendSpot();
      if (cook && time - cookAt >= COOK_AGAIN_MS) sendCook();
      if (dishes && time - dishAt >= COOK_AGAIN_MS) sendDishes();
    },
    /** 写到哪了 */
    pen(text: string, isOpen: boolean) {
      const next = Array.from(text).slice(0, DIARY_LINE_MAX).join("");
      if (next === draft && isOpen === open) return;
      draft = next;
      open = isOpen;
      penDirty = true;
      if (now() - penAt >= PEN_EVERY_MS) sendPen();
    },
    /** 手写到哪了（水晶球那边已经隔一会儿才送一次） */
    hand(from: number, count: number, strokes: string) { post({ t: "ink", f: from, c: count, s: strokes }); },
    listen(frame: ListenFrame) { post(frame); },
    /** 走到哪了；null：退出小屋了 */
    at(next: GlobeSpot | null) {
      spot = next;
      spotDirty = true;
      if (now() - spotAt >= SPOT_EVERY_MS) sendSpot();
    },
    /** 选好了食材、又切了一刀 */
    cook(log: string) { cook = log; sendCook(); },
    /** 做好的菜摆到哪了 */
    dish(next: { v: number; l: string; s: string[] }) { const known = dishes?.s; dishes = next; sendDishes(Boolean(known) && next.s.every((s) => known?.includes(s))); },
    /** 看过对方的句子了：只送这几条，正在写的草稿不动 */
    saw(count: number) { sendLast(book(), count); },
    /** 落笔成句：把自己这支笔的最后几条送过去 */
    wrote(count = 1) {
      draft = "";
      sendLast(book(), count);
      // 收起草稿晚一步发，让写完的那句先到
      penAt = now();
      penDirty = true;
    },
    get together() { return Boolean(peer && now() - peer.seenAt <= DIARY_TIMEOUT_MS); },
    /** 对方说了再见 */
    lost() { if (peer) gone(); },
    close() { closed = true; peer = null; },
  };
}
