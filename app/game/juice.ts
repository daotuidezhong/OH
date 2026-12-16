// 橙子榨汁：每完成一次专注收获 1 个橙子，橙子可以放进榨汁机榨成橙汁。
// 用量按真实情况估算：一个中等大小的橙子大约能榨出 50ml 果汁，
// 一只常见的玻璃杯装满是 300ml，所以 6 个橙子正好一满杯，3 个是半杯。

export const JUICE_PER_ORANGE_ML = 50;
export const JUICE_CUP_ML = 300;
export const ORANGES_PER_CUP = JUICE_CUP_ML / JUICE_PER_ORANGE_ML; // 6
export const JUICE_BONUS_CAP = 12;

export type JuiceState = {
  oranges: number;     // 篮子里还有几个橙子
  juiceMl: number;     // 杯子里现在有多少毫升橙汁
  juiceBonus: number;  // 喝过橙汁后，下一次专注额外得到的草莓
  drunkMl: number;     // 一共喝了多少毫升
  cupsDrunk: number;   // 一共喝完了几杯（按 300ml 折算）
};

export const INITIAL_JUICE: JuiceState = { oranges: 0, juiceMl: 0, juiceBonus: 0, drunkMl: 0, cupsDrunk: 0 };

function count(value: unknown, fallback = 0) {
  const number = Math.floor(Number(value ?? fallback));
  return Number.isFinite(number) && number > 0 ? number : 0;
}

export function normalizeJuice(saved: Partial<JuiceState> | undefined, legacyOranges = 0): JuiceState {
  return {
    // 老存档没有橙子库存：把以前完成过的专注次数补成橙子
    oranges: saved?.oranges === undefined ? count(legacyOranges) : count(saved.oranges),
    juiceMl: Math.min(JUICE_CUP_ML, count(saved?.juiceMl)),
    juiceBonus: Math.min(JUICE_BONUS_CAP, count(saved?.juiceBonus)),
    drunkMl: count(saved?.drunkMl),
    cupsDrunk: count(saved?.cupsDrunk),
  };
}

/** 杯子里还能再榨几个橙子 */
export function maxSqueezable(state: Pick<JuiceState, "oranges" | "juiceMl">) {
  const room = Math.floor((JUICE_CUP_ML - state.juiceMl) / JUICE_PER_ORANGE_ML);
  return Math.max(0, Math.min(state.oranges, room));
}

export function squeezeOranges<T extends JuiceState>(state: T, oranges: number): T {
  const used = Math.min(Math.max(0, Math.floor(oranges)), maxSqueezable(state));
  if (!used) return state;
  return { ...state, oranges: state.oranges - used, juiceMl: state.juiceMl + used * JUICE_PER_ORANGE_ML };
}

/** 一杯的名字：按杯子满的程度 */
export function cupLabel(ml: number) {
  if (ml <= 0) return "空杯子";
  if (ml >= JUICE_CUP_ML) return "满满一杯";
  if (ml >= 250) return "快满一杯";
  if (ml >= 200) return "大半杯";
  if (ml >= 150) return "半杯";
  if (ml >= 100) return "小半杯";
  return "一小口";
}

export type JuiceEffect = { bonus: number; full: boolean; text: string };

/**
 * 喝橙汁的效果：维 C 让人更有精神，下一次专注完成时额外多拿草莓。
 * 每 50ml（一个橙子）+1 颗，满满一杯再额外 +2，一共 +8；
 * 加成会累加到下一次专注，最多攒 12 颗。
 */
export function juiceEffect(ml: number): JuiceEffect {
  const oranges = Math.floor(Math.max(0, ml) / JUICE_PER_ORANGE_ML);
  const full = ml >= JUICE_CUP_ML;
  const bonus = oranges + (full ? 2 : 0);
  const text = !bonus ? "先榨一点橙汁吧"
    : full ? `元气满满！下一次专注额外 🍓+${bonus}`
    : `精神一点点～下一次专注额外 🍓+${bonus}`;
  return { bonus, full, text };
}

export function drinkJuice<T extends JuiceState>(state: T): { state: T; effect: JuiceEffect } {
  const effect = juiceEffect(state.juiceMl);
  if (!effect.bonus) return { state, effect };
  const drunkMl = state.drunkMl + state.juiceMl;
  return {
    state: {
      ...state,
      juiceMl: 0,
      juiceBonus: Math.min(JUICE_BONUS_CAP, state.juiceBonus + effect.bonus),
      drunkMl,
      cupsDrunk: Math.floor(drunkMl / JUICE_CUP_ML),
    },
    effect,
  };
}
