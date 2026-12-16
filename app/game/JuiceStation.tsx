"use client";

import { cupLabel, JUICE_CUP_ML, JUICE_PER_ORANGE_ML, juiceEffect, maxSqueezable, ORANGES_PER_CUP, type JuiceState } from "./juice";

// 杯子内部的高度（SVG 坐标），液面按 毫升 / 300ml 的比例升降
const CUP_TOP = 60;
const CUP_BOTTOM = 131;
const CUP_DEPTH = CUP_BOTTOM - CUP_TOP;

const PRESETS = [
  { oranges: 1, label: "一小口" },
  { oranges: 3, label: "半杯" },
  { oranges: ORANGES_PER_CUP, label: "满杯" },
];

type Props = {
  state: JuiceState;
  pick: number;
  motion: "squeeze" | "sip" | null;
  onPick: (oranges: number) => void;
  onSqueeze: () => void;
  onDrink: () => void;
};

function JuiceScene({ ml, motion }: { ml: number; motion: Props["motion"] }) {
  const level = Math.min(1, ml / JUICE_CUP_ML);
  return (
    <svg className={`juice-scene ${motion ? `is-${motion}` : ""}`} viewBox="0 0 214 142" role="img" aria-label={`榨汁机和玻璃杯，杯子里有 ${ml} 毫升橙汁`}>
      <defs>
        <linearGradient id="juice-liquid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffbe45" />
          <stop offset="1" stopColor="#ef8420" />
        </linearGradient>
        <clipPath id="juice-cup-inside"><path d="M143.5 60 H200.5 L195 131 H149 Z" /></clipPath>
      </defs>

      {/* 榨汁机 */}
      <g className="juicer">
        <ellipse cx="51" cy="134" rx="42" ry="5" fill="rgba(90,53,23,.14)" />
        <rect x="16" y="50" width="70" height="80" rx="15" fill="#fff4dd" stroke="#5a3517" strokeWidth="3" />
        <rect x="24" y="60" width="9" height="58" rx="4.5" fill="#fff" opacity=".7" />
        <path d="M86 54 h20 q6 0 6 6 v4 h-6 v-2 h-20 z" fill="#fff4dd" stroke="#5a3517" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="51" cy="104" r="9" fill="var(--desk-accent, #e8742f)" stroke="#5a3517" strokeWidth="3" />
        <circle cx="48" cy="101" r="2.4" fill="#fff" opacity=".8" />
        <ellipse cx="51" cy="50" rx="41" ry="9" fill="#f4d3a1" stroke="#5a3517" strokeWidth="3" />
        <path d="M35 49 Q51 14 67 49 Z" fill="#fffaf0" stroke="#5a3517" strokeWidth="3" strokeLinejoin="round" />
        <path d="M45 47 L50 24 M57 47 L52 24" stroke="#d9b98f" strokeWidth="2" strokeLinecap="round" />
        <g className="juicer-orange">
          <path d="M31 40 A20 20 0 0 1 71 40 Z" fill="#f39a24" stroke="#5a3517" strokeWidth="3" strokeLinejoin="round" />
          <path d="M37 38 A14 14 0 0 1 65 38" fill="none" stroke="#ffd27a" strokeWidth="3" />
          <path d="M51 38 V26 M51 38 L42 30 M51 38 L60 30" stroke="#ffd27a" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>

      {/* 从出汁口流进杯子的橙汁 */}
      <path className="juice-stream" d="M109 63 Q128 60 166 128" fill="none" stroke="#f7a21f" strokeWidth="5" strokeLinecap="round" />

      {/* 玻璃杯 */}
      <g className="juice-glass">
        <ellipse cx="172" cy="136" rx="30" ry="4.5" fill="rgba(90,53,23,.14)" />
        <path d="M140 57 H204 L198 134 H146 Z" fill="rgba(255,255,255,.55)" />
        <g clipPath="url(#juice-cup-inside)">
          <g className="juice-liquid" style={{ transform: `translateY(${(1 - level) * CUP_DEPTH + (level ? 0 : 6)}px)` }}>
            <rect x="140" y={CUP_TOP} width="64" height={CUP_DEPTH + 8} fill="url(#juice-liquid)" />
            <rect x="140" y={CUP_TOP} width="64" height="5" fill="#ffd98a" />
            <circle cx="156" cy={CUP_TOP + 18} r="1.8" fill="#ffe0a0" />
            <circle cx="183" cy={CUP_TOP + 30} r="1.5" fill="#ffe0a0" />
            <circle cx="168" cy={CUP_TOP + 47} r="2" fill="#ffe0a0" />
            <circle cx="189" cy={CUP_TOP + 58} r="1.6" fill="#ffe0a0" />
          </g>
        </g>
        {/* 刻度：每一格 50ml（一个橙子），中间那条是半杯 */}
        {Array.from({ length: ORANGES_PER_CUP - 1 }, (_, index) => {
          const y = CUP_BOTTOM - ((index + 1) / ORANGES_PER_CUP) * CUP_DEPTH;
          const half = index + 1 === ORANGES_PER_CUP / 2;
          const x = 145.5 + ((y - CUP_TOP) / CUP_DEPTH) * 4;
          return <path key={index} d={`M${x} ${y} h${half ? 11 : 6}`} stroke="#b98a5e" strokeWidth={half ? 2.2 : 1.6} strokeLinecap="round" opacity=".75" />;
        })}
        <path d="M190 66 L186 124" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
        <path d="M140 57 H204 L198 134 H146 Z" fill="none" stroke="#5a3517" strokeWidth="3" strokeLinejoin="round" />
        {ml >= JUICE_CUP_ML && (
          <g className="juice-garnish">
            <path d="M178 22 L170 120" stroke="#5a3517" strokeWidth="7" strokeLinecap="round" />
            <path d="M178 22 L170 120" stroke="#f26d6d" strokeWidth="4" strokeLinecap="round" strokeDasharray="7 6" />
            <circle cx="201" cy="56" r="11" fill="#ffd27a" stroke="#5a3517" strokeWidth="2.5" />
            <circle cx="201" cy="56" r="7" fill="#f39a24" />
            <path d="M201 49 V63 M194 56 H208 M196 51 L206 61 M206 51 L196 61" stroke="#ffd27a" strokeWidth="1.2" />
          </g>
        )}
      </g>
    </svg>
  );
}

export default function JuiceStation({ state, pick, motion, onPick, onSqueeze, onDrink }: Props) {
  const room = maxSqueezable(state);
  const use = Math.min(pick, room);
  const after = state.juiceMl + use * JUICE_PER_ORANGE_ML;
  const preview = juiceEffect(after);
  const now = juiceEffect(state.juiceMl);
  const cupFull = state.juiceMl >= JUICE_CUP_ML;
  const squeezeHint = !state.oranges ? "篮子空了，完成一次专注就有橙子"
    : cupFull ? "杯子满啦，先喝掉吧"
    : use < pick ? (state.oranges < pick ? `篮子里只有 ${state.oranges} 个橙子` : `杯子只装得下 ${room} 个的量`)
    : "";

  return (
    <section className="juice-station" aria-label="鲜榨橙汁站">
      <header>
        <b>鲜榨橙汁站</b>
        <span className="juice-stock" title="完成一次专注收获 1 个橙子"><img src="/game/pomodoro-orange.png" alt="" draggable={false} />× {state.oranges}</span>
      </header>
      <div className="juice-body">
        <div className="juice-stage">
          <JuiceScene ml={state.juiceMl} motion={motion} />
          <small className="juice-level"><b>{state.juiceMl}</b> / {JUICE_CUP_ML}ml · {cupLabel(state.juiceMl)}</small>
        </div>
        <div className="juice-controls">
          <span className="juice-label">放几个橙子</span>
          <div className="juice-stepper">
            <button type="button" aria-label="少放一个" onClick={() => onPick(pick - 1)} disabled={pick <= 1}>−</button>
            <b aria-live="polite">{pick}</b>
            <button type="button" aria-label="多放一个" onClick={() => onPick(pick + 1)} disabled={pick >= ORANGES_PER_CUP}>+</button>
          </div>
          <div className="juice-presets">
            {PRESETS.map((item) => <button key={item.oranges} type="button" className={pick === item.oranges ? "selected" : ""} onClick={() => onPick(item.oranges)}>{item.label}<small>{item.oranges} 个</small></button>)}
          </div>
          <p className="juice-preview">{use ? <>+{use * JUICE_PER_ORANGE_ML}ml → {cupLabel(after)} · 🍓+{preview.bonus}</> : "现在榨不了"}</p>
          <div className="juice-actions">
            <button type="button" className="juice-squeeze" onClick={onSqueeze} disabled={!use || motion !== null}>{motion === "squeeze" ? "榨汁中…" : `榨 ${use || pick} 个`}</button>
            <button type="button" className="juice-drink" onClick={onDrink} disabled={!now.bonus || motion !== null}>{motion === "sip" ? "咕嘟咕嘟…" : "喝掉"}</button>
          </div>
        </div>
      </div>
      <p className="juice-effect">
        {squeezeHint ? <span className="juice-warn">{squeezeHint}</span> : null}
        {state.juiceBonus
          ? <span>已攒下 <b>🍓+{state.juiceBonus}</b>，下一次专注完成时一起发</span>
          : <span>{state.juiceMl ? `现在喝：${now.text}` : "每个橙子榨 50ml；喝掉后下一次专注多拿草莓，满杯额外 +2"}</span>}
        {state.drunkMl > 0 && <em>已经喝了 {state.drunkMl}ml{state.cupsDrunk ? `（${state.cupsDrunk} 杯）` : ""}</em>}
      </p>
    </section>
  );
}
