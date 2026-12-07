// 自习室窗外：和 OH 小屋窗外是同一片雪林（public/game/christmas/forest-*.webp），
// 天色跟着时间（和小屋一样按北京时间）慢慢变：清晨粉紫 → 白天晴蓝 → 傍晚深蓝 → 夜里再暗一些。

export type SkyImage = "morning" | "noon" | "evening";
export type Sky = { from: SkyImage; to: SkyImage; mix: number; dark: number; light: number };

export const SKY_IMAGES: SkyImage[] = ["morning", "noon", "evening"];
export const skySrc = (image: SkyImage) => `/game/christmas/forest-${image}.webp`;

/** 夜里在傍晚那张图上再压多暗 */
export const NIGHT_DARK = 0.5;

// 关键时刻（一天里的第几分钟）：两个关键时刻之间平滑过渡
const h = (hour: number, minute = 0) => hour * 60 + minute;
const KEYS: { at: number; image: SkyImage; dark: number }[] = [
  { at: h(0), image: "evening", dark: NIGHT_DARK },
  { at: h(5), image: "evening", dark: NIGHT_DARK },
  { at: h(6, 30), image: "morning", dark: 0 },
  { at: h(9, 30), image: "morning", dark: 0 },
  { at: h(11, 30), image: "noon", dark: 0 },
  { at: h(15), image: "noon", dark: 0 },
  { at: h(17), image: "evening", dark: 0 },
  { at: h(18, 30), image: "evening", dark: 0 },
  { at: h(20, 30), image: "evening", dark: NIGHT_DARK },
  { at: h(24), image: "evening", dark: NIGHT_DARK },
];

const smooth = (t: number) => t * t * (3 - 2 * t);
const DAYLIGHT: Record<SkyImage, number> = { morning: 0.7, noon: 1, evening: 0.25 };

/** 一天里第 minutes 分钟的天色：底图 from、叠上去的 to 和它的不透明度 mix、夜色 dark、屋里的天光 light（0..1）。 */
export function skyAt(minutes: number): Sky {
  const m = ((minutes % 1440) + 1440) % 1440;
  let index = KEYS.length - 2;
  for (let i = 0; i < KEYS.length - 1; i += 1) {
    if (m < KEYS[i + 1].at) { index = i; break; }
  }
  const a = KEYS[index];
  const b = KEYS[index + 1];
  const t = smooth((m - a.at) / (b.at - a.at));
  const dark = a.dark + (b.dark - a.dark) * t;
  const mix = a.image === b.image ? 0 : t;
  const light = (DAYLIGHT[a.image] * (1 - mix) + DAYLIGHT[b.image] * mix) * (1 - dark / NIGHT_DARK);
  return { from: a.image, to: b.image, mix, dark, light: Math.max(0, light) };
}

const shanghaiClock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** 北京时间的一天里第几分钟（小屋的早中晚也按北京时间算） */
export function shanghaiMinutes(date = new Date()) {
  const [hour, minute] = shanghaiClock.format(date).split(":").map(Number);
  return hour * 60 + minute;
}
