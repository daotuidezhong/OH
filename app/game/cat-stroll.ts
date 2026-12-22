import type { Point } from "./furniture";
import { getWalkDirection, type WalkDirection } from "./movement-direction.ts";
import { clampToScene, getWalkPath, type Rect } from "./scene.ts";
import { WALK_CYCLE_CAT_WIDTHS } from "./walk-motion.ts";

// Roommates stroll in stop-motion: one hop per animation tick, with each drawn leg frame held
// for exactly two ticks. No tweening between hops, so they read as pixel sprites, not puppets.
const TICKS_PER_LEG_FRAME = 2;
export const STROLL_STEP_CAT_WIDTHS = WALK_CYCLE_CAT_WIDTHS / 4 / TICKS_PER_LEG_FRAME;
export const STROLL_SETTLE_TICKS = 2;

export type StrollStep = { point: Point; direction: WalkDirection; frame: number };

/** One entry per animation tick, ending exactly on the last point of the path. */
export function planStroll(path: Point[], room: { width: number; height: number }, catWidth: number): StrollStep[] {
  const steps: StrollStep[] = [];
  const hop = catWidth * STROLL_STEP_CAT_WIDTHS;
  for (let index = 1; index < path.length; index += 1) {
    const from = path[index - 1];
    const to = path[index];
    const length = Math.hypot((to.x - from.x) * room.width / 100, (to.y - from.y) * room.height / 100);
    const hops = Math.max(1, Math.round(length / hop));
    const direction = getWalkDirection(from, to);
    for (let step = 1; step <= hops; step += 1) {
      steps.push({
        point: { x: from.x + (to.x - from.x) * step / hops, y: from.y + (to.y - from.y) * step / hops },
        direction, frame: Math.floor(steps.length / TICKS_PER_LEG_FRAME) % 4,
      });
    }
  }
  return steps;
}

/** The floor another cat takes up, so a stroll neither ends on it nor cuts through it. */
export function catFootprint(point: Point): Rect {
  return { left: point.x - 6, right: point.x + 6, top: point.y - 4, bottom: point.y + 4 };
}

/** A short walk to a free spot nearby, or null when the cat is boxed in. */
export function pickStrollPath(from: Point, obstacles: Rect[], maxY: number, random: () => number = Math.random): Point[] | null {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const angle = random() * Math.PI * 2;
    const distance = 8 + random() * 10;
    const target = clampToScene({ x: from.x + Math.cos(angle) * distance, y: from.y + Math.sin(angle) * distance * .5 }, "room", obstacles);
    if (target.y > maxY || Math.hypot(target.x - from.x, target.y - from.y) < 5) continue;
    const path = getWalkPath(from, target, "room", obstacles);
    if (path.length && path.length <= 2) return [from, ...path];
  }
  return null;
}
