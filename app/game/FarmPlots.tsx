import type { CSSProperties, MouseEvent, PointerEvent } from "react";
import { cropItems, formatRemaining, getCropProgress, getCropStage, type CropId, type CropPlotState } from "./farm";
import { FARM_FOODS } from "./pantry";

/** 每块田在院子那张图上的位置（百分比） */
export const PLOT_POSITIONS = [
  { x: 38.1, y: 45.4, width: 10.1, height: 9.8 }, { x: 47.6, y: 45.4, width: 9.6, height: 9.8 }, { x: 57.3, y: 45.4, width: 9.6, height: 9.8 }, { x: 67, y: 45.4, width: 10.2, height: 9.8 },
  { x: 36.4, y: 56.8, width: 11.6, height: 11.8 }, { x: 47.4, y: 56.8, width: 10.2, height: 11.8 }, { x: 58.2, y: 56.8, width: 10.6, height: 11.8 }, { x: 68.9, y: 56.8, width: 11.9, height: 11.8 },
  { x: 34.2, y: 71, width: 13.7, height: 15.2 }, { x: 46.7, y: 71, width: 12.4, height: 15.2 }, { x: 59, y: 71, width: 12.4, height: 15.2 }, { x: 71.4, y: 71, width: 13.6, height: 15.2 },
];

/** 一块田里几棵怎么站：收几份就种几棵，前排挡着后排 */
const ROWS: Record<number, { size: number; spots: [x: number, y: number][] }> = {
  2: { size: 126, spots: [[33, 62], [61, 85]] },
  3: { size: 132, spots: [[30, 54], [70, 52], [50, 86]] },
  4: { size: 126, spots: [[32, 50], [69, 48], [29, 86], [67, 85]] },
  5: { size: 112, spots: [[27, 49], [51, 46], [75, 49], [37, 86], [64, 85]] },
};

const FOOD_CROPS = new Set<string>(FARM_FOODS.map((food) => food.id));

/** 收下来的作物的图标。草莓、猫薄荷、向日葵没有单独的果实图，用成熟的那棵 */
export function CropIcon({ id }: { id: CropId }) {
  return FOOD_CROPS.has(id)
    ? <span className="crop-icon"><img src={`/game/raw-${id}.png`} alt="" /></span>
    : <span className="crop-icon plant"><img src={`/game/crop-${id}-mature.png`} alt="" /></span>;
}

export type PlotEffect = { index: number; type: "seed" | "water" | "harvest" };

type Props = {
  plots: CropPlotState[];
  now: number;
  selectedSeed: CropId | null;
  effects: PlotEffect[];
  onPress: (index: number, event: PointerEvent) => void;
  onActivate: (index: number, event: MouseEvent) => void;
};

/** 院子里的十二块田。按钮只管点哪块（按田的形状裁过），菜画在它上面一层，长高了也不会被裁掉 */
export default function FarmPlots({ plots, now, selectedSeed, effects, onPress, onActivate }: Props) {
  return PLOT_POSITIONS.map((position, index) => {
    const plot = plots[index];
    const crop = plot && cropItems.find((item) => item.id === plot.cropId)!;
    const stage = getCropStage(plot, now);
    const dry = Boolean(plot && !plot.wateredAt);
    const ripe = Boolean(plot) && stage === "mature";
    const row = crop && (ROWS[crop.harvest] ?? ROWS[5]);
    const place: CSSProperties = { left: `${position.x}%`, top: `${position.y}%`, width: `${position.width}%`, height: `${position.height}%`, zIndex: Math.round(position.y) };
    const seedName = cropItems.find((item) => item.id === selectedSeed)?.name;
    const tip = !crop ? (seedName ? `种${seedName}` : "空田 · 点一下挑种子")
      : ripe ? `${crop.name} · 点一下收 ${crop.harvest} 份`
      : dry ? `${crop.name} · 点一下浇水`
      : `${crop.name} · 还要 ${formatRemaining(plot, now) || "一会儿"}`;
    return [
      <button key={`plot-${index}`} type="button" data-interactive data-plot={index} className="farm-plot" style={place} onPointerDown={(event) => onPress(index, event)} onClick={(event) => onActivate(index, event)} aria-label={tip} />,
      <div key={`bed-${index}`} className={`farm-bed ${plot && !dry ? "wet" : ""}`} style={place} aria-hidden="true">
        {plot && row?.spots.map(([x, y], spot) => <img key={spot} className="crop-plant" data-mirrored={(index + spot) % 2 === 1 || undefined} src={`/game/crop-${plot.cropId}-${stage}.png`} alt="" style={{ left: `${x}%`, top: `${y}%`, width: `${row.size}%` }} />)}
        {effects.filter((effect) => effect.index === index).map((effect) => <img key={effect.type} className="plot-effect" src={`/game/effect-${effect.type}.png`} alt="" />)}
      </div>,
      <span key={`tip-${index}`} className={`plot-tip ${dry ? "dry" : ripe ? "ripe" : ""}`} style={{ left: place.left, top: `${position.y - position.height / 2}%` }} aria-hidden="true">
        {dry && <svg className="plot-mark" viewBox="0 0 9 12" shapeRendering="crispEdges"><path fill="#24557a" d="M4 0h1v1h1v2h1v2h1v2h1v3H8v1H7v1H2v-1H1v-1H0V7h1V5h1V3h1V1h1z" /><path fill="#6cc4ef" d="M4 2h1v2h1v2h1v2h1v2H7v1H2v-1H1V8h1V6h1V4h1z" /><path fill="#dff6ff" d="M3 6h1v3H3z" /></svg>}
        {ripe && <svg className="plot-mark" viewBox="0 0 11 11" shapeRendering="crispEdges"><path fill="#8a5510" d="M5 0h1v3h1v1h1v1h3v1H8v1H7v1H6v3H5V8H4V7H3V6H0V5h3V4h1V3h1z" /><path fill="#ffe27a" d="M5 2h1v2h1v1h2v1H7v1H6v2H5V7H4V6H2V5h2V4h1z" /></svg>}
        <b>{tip}</b>
        {plot && !dry && !ripe && <progress className="crop-progress" max={1} value={getCropProgress(plot, now)} />}
      </span>,
    ];
  });
}
