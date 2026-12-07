// 自习室按参考图一比一还原：所有坐标都是参考图（1620×971）里的像素位置。
// 素材由 build/art/study-ref/build_assets.py 从参考图切出来，玩偶的位置和那里生成的 layout.json 一致。

export const STAGE_W = 1620;
export const STAGE_H = 971;

export type Box = { x: number; y: number; w: number; h: number };
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/**
 * 座位和放映厅一样固定：创建房间的人坐右边（白色戴蓝色耳机的玩偶），加入的人坐左边（粉色蝴蝶结玩偶）。
 * 房间图里两把椅子都是空的；谁在自习室里，谁的玩偶就叠上去（连同椅背一圈原图像素，边缘羽化）。
 */
export const SPRITES = {
  room: { src: "/study/room.webp", ...box(0, 0, STAGE_W, STAGE_H) },
  dollLeft: { src: "/study/doll-left.webp", ...box(481, 479, 241, 291) },
  dollRight: { src: "/study/doll-right.webp", ...box(922, 474, 200, 294) },
} as const;

/** 窗户玻璃的外框（下雪动画只画在这里，再用 glass.webp 遮掉窗框和橙子钟）。 */
export const WINDOW = box(505, 70, 612, 352);
export const GLASS_MASK = "/study/glass.webp";

/** 窗台上的橙子钟：点它打开橙子专注钟（和 TA 一起专注），走着的时候上面挂一个小计时牌。 */
export const ORANGE_CLOCK = box(776, 372, 74, 80);

/** 墙上计划板：整块（点击、左右滑动的范围）和里面的纸（画计划的地方）。 */
export const PLANNER_BOARD = box(66, 204, 272, 236);
export const PLANNER_PAPER = box(87, 257, 230, 162);
/** 计划板下方的翻页标签 */
export const PLANNER_TABS = { x: 202, y: 458 } as const;

/** 唱片机和唱片柜（点击打开黑胶唱片） */
export const RECORD_PLAYER = box(1308, 340, 256, 440);
/** 唱机转盘的中心，放歌时音符从这里飘出来 */
export const TURNTABLE = { x: 1420, y: 470 } as const;

/** 气泡挂在头的外侧：左边座位的冒在粉色玩偶左边，右边座位的冒在白色玩偶右边。 */
export const BUBBLE = { left: { x: 488, y: 560 }, right: { x: 1112, y: 560 } } as const;
/** 空座位上的提示（椅背上方） */
export const EMPTY_SEAT = { left: { x: 586, y: 610 }, right: { x: 1052, y: 610 } } as const;

/** 界面元素（票根、右上按钮、聊天条），尺寸随舞台一起缩放。 */
export const UI = {
  ticket: box(14, 18, 236, 87),
  controls: box(1474, 18, 132, 196),
  chat: box(430, 890, 760, 62),
} as const;

export type Side = "left" | "right";
/** 创建房间的人（master）坐右边，加入的人（member）坐左边；没配对（网页版）时坐右边。 */
export function seatOf(role: string | undefined): Side {
  return role === "member" ? "left" : "right";
}
export const otherSide = (side: Side): Side => (side === "left" ? "right" : "left");

export function place(item: Box): { left: string; top: string; width: string; height: string } {
  return {
    left: `${(item.x / STAGE_W) * 100}%`,
    top: `${(item.y / STAGE_H) * 100}%`,
    width: `${(item.w / STAGE_W) * 100}%`,
    height: `${(item.h / STAGE_H) * 100}%`,
  };
}

export function point(x: number, y: number): { left: string; top: string } {
  return { left: `${(x / STAGE_W) * 100}%`, top: `${(y / STAGE_H) * 100}%` };
}
