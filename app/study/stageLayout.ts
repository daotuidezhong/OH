// 自习室按参考图一比一还原：所有坐标都是参考图（1672×941）里的像素位置。
// 素材由 build/art/study-ref/build_assets.py 从参考图切出来，玩偶的位置和那里生成的 layout.json 一致。

export const STAGE_W = 1672;
export const STAGE_H = 941;

export type Box = { x: number; y: number; w: number; h: number };
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/**
 * 座位：本机的人总是坐右边（戴蓝色耳机的小熊），TA 总是坐左边（戴粉色蝴蝶结的小兔），见 seatOf。
 * 房间图里两把椅子都是空的；谁在自习室里，谁的玩偶就叠上去（连同椅背一圈原图像素，边缘羽化）。
 */
export const SPRITES = {
  room: { src: "/study/room.webp", ...box(0, 0, STAGE_W, STAGE_H) },
  dollLeft: { src: "/study/doll-left.webp", ...box(515, 340, 233, 323) },
  dollRight: { src: "/study/doll-right.webp", ...box(915, 330, 265, 349) },
} as const;

/** 窗户玻璃的外框（下雪动画只画在这里，再用 glass.webp 遮掉窗框和橙子钟）。 */
export const WINDOW = box(575, 97, 513, 210);
export const GLASS_MASK = "/study/glass.webp";

/** 窗台上的橙子钟：点它打开橙子专注钟（和 TA 一起专注），走着的时候上面挂一个小计时牌。 */
export const ORANGE_CLOCK = box(794, 252, 90, 92);

/** 墙上计划板：整块（点击、左右滑动的范围）和里面的纸（画计划的地方）。 */
export const PLANNER_BOARD = box(42, 40, 324, 276);
export const PLANNER_PAPER = box(64, 120, 280, 172);
/** 计划板下方的翻页标签 */
export const PLANNER_TABS = { x: 204, y: 334 } as const;

/** 唱片机和唱片柜（点击打开黑胶唱片） */
export const RECORD_PLAYER = box(1345, 180, 290, 535);
/** 唱机转盘的中心，放歌时音符从这里飘出来 */
export const TURNTABLE = { x: 1455, y: 352 } as const;

/** 气泡挂在头的外侧：左边座位的冒在小兔左边，右边座位的冒在小熊右边。 */
export const BUBBLE = { left: { x: 520, y: 400 }, right: { x: 1168, y: 400 } } as const;
/** 空座位上的提示（椅背上方） */
export const EMPTY_SEAT = { left: { x: 630, y: 515 }, right: { x: 1077, y: 515 } } as const;

/** 界面元素（票根、右上按钮、聊天条），尺寸随舞台一起缩放。 */
export const UI = {
  ticket: box(14, 838, 236, 87),
  controls: box(1236, 14, 132, 196),
  chat: box(456, 862, 760, 62),
} as const;

export type Side = "left" | "right";
/**
 * 每台电脑上都是“我”坐右边（戴蓝色耳机的小熊），TA 坐左边（戴粉色蝴蝶结的小兔），和谁创建房间、谁先进门都无关。
 * 所以两台电脑看到的画面是镜像的：我这边我是小熊，TA 那边 TA 自己是小熊、我是小兔。
 */
export function seatOf(_role?: string): Side {
  return "right";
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
