export type CropId = "strawberry" | "carrot" | "tomato" | "catnip" | "sunflower" | "pumpkin" | "scallion" | "potato" | "pepper" | "eggplant" | "cucumber" | "bokchoy" | "garlic";
export type CropStage = "seed" | "seedling" | "growing" | "mature";
export type CropPlotState = { cropId: CropId; plantedAt: number; wateredAt: number | null } | null;
export type SeedInventory = Record<CropId, number>;
export type ProduceInventory = Record<CropId, number>;

/** harvest：一包种子能种满一块地，熟了收几份 */
export const cropItems: { id: CropId; name: string; seedPrice: number; growMs: number; harvest: number }[] = [
  { id: "strawberry", name: "草莓", seedPrice: 2, growMs: 30 * 60_000, harvest: 5 },
  { id: "scallion", name: "小葱", seedPrice: 2, growMs: 20 * 60_000, harvest: 5 },
  { id: "bokchoy", name: "小白菜", seedPrice: 3, growMs: 30 * 60_000, harvest: 5 },
  { id: "carrot", name: "胡萝卜", seedPrice: 3, growMs: 45 * 60_000, harvest: 5 },
  { id: "garlic", name: "大蒜", seedPrice: 3, growMs: 60 * 60_000, harvest: 5 },
  { id: "tomato", name: "番茄", seedPrice: 4, growMs: 90 * 60_000, harvest: 4 },
  { id: "cucumber", name: "黄瓜", seedPrice: 4, growMs: 90 * 60_000, harvest: 3 },
  { id: "potato", name: "土豆", seedPrice: 4, growMs: 2 * 60 * 60_000, harvest: 5 },
  { id: "pepper", name: "青椒", seedPrice: 5, growMs: 2 * 60 * 60_000, harvest: 3 },
  { id: "catnip", name: "猫薄荷", seedPrice: 5, growMs: 2 * 60 * 60_000, harvest: 3 },
  { id: "eggplant", name: "茄子", seedPrice: 6, growMs: 3 * 60 * 60_000, harvest: 3 },
  { id: "sunflower", name: "向日葵", seedPrice: 7, growMs: 3 * 60 * 60_000, harvest: 3 },
  { id: "pumpkin", name: "南瓜", seedPrice: 10, growMs: 6 * 60 * 60_000, harvest: 2 },
];

export const INITIAL_SEEDS: SeedInventory = Object.fromEntries(cropItems.map((crop) => [crop.id, 1])) as SeedInventory;
export const INITIAL_PRODUCE: ProduceInventory = Object.fromEntries(cropItems.map((crop) => [crop.id, 0])) as ProduceInventory;
export const EMPTY_FARM: CropPlotState[] = Array.from({ length: 12 }, () => null);

export function getCropProgress(plot: CropPlotState, now = Date.now()) {
  if (!plot?.wateredAt) return 0;
  const crop = cropItems.find((item) => item.id === plot.cropId)!;
  return Math.min(1, Math.max(0, now - plot.wateredAt) / crop.growMs);
}

export function getCropStage(plot: CropPlotState, now = Date.now()): CropStage {
  const progress = getCropProgress(plot, now);
  if (progress >= 1) return "mature";
  if (progress >= .6) return "growing";
  if (progress >= .25) return "seedling";
  return "seed";
}

export function waterUnwateredPlots(plots: CropPlotState[], now = Date.now()) {
  return plots.map((plot) => plot && plot.wateredAt === null ? { ...plot, wateredAt: now } : plot);
}

/** 还要多久才熟；没浇水的不会长 */
export function formatRemaining(plot: CropPlotState, now = Date.now()) {
  if (!plot?.wateredAt) return "";
  const crop = cropItems.find((item) => item.id === plot.cropId)!;
  const minutes = Math.ceil((plot.wateredAt + crop.growMs - now) / 60_000);
  if (minutes <= 0) return "";
  return minutes < 60 ? `${minutes} 分钟` : `${Math.floor(minutes / 60)} 小时${minutes % 60 ? ` ${minutes % 60} 分` : ""}`;
}

export function formatGrowTime(growMs: number) {
  const minutes = growMs / 60_000;
  return minutes < 60 ? `${minutes} 分钟` : `${minutes / 60} 小时`;
}

export function getCookingProgress(startedAt: number, endsAt: number, now = Date.now()) {
  return Math.min(1, Math.max(0, (now - startedAt) / (endsAt - startedAt)));
}

export function formatCookingTime(endsAt: number, now = Date.now()) {
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
