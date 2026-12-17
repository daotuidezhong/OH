"use client";

import PixelIcon from "./PixelIcon";
import type { CSSProperties } from "react";
import { cupLabel, JUICE_CUP_ML, JUICE_PER_ORANGE_ML, juiceEffect, maxSqueezable, ORANGES_PER_CUP, type JuiceState } from "./juice";

// 杯子内部的高度（SVG 坐标），液面按 毫升 / 300ml 的比例升降
const CUP_TOP = 104;
const CUP_BOTTOM = 146;
const CUP_DEPTH = CUP_BOTTOM - CUP_TOP;
const PRESS_MS = 560;

/** 动画时长：榨汁按橙子个数一下一下压，喝一口固定 1.1 秒 */
export function juiceMotionMs(motion: "squeeze" | "sip", presses = 1) {
  return motion === "squeeze" ? 500 + Math.max(1, presses) * PRESS_MS + 300 : 1100;
}

const PRESETS = [
  { oranges: 1, label: "一小口" },
  { oranges: 3, label: "半杯" },
  { oranges: ORANGES_PER_CUP, label: "满杯" },
];

type Props = {
  state: JuiceState;
  pick: number;
  motion: "squeeze" | "sip" | null;
  presses?: number;
  onPick: (oranges: number) => void;
  onSqueeze: () => void;
  onDrink: () => void;
};

const CUP_PATH = "M138 102 Q136 140 146 147 Q170 152 194 147 Q204 140 202 102 Z";
const INK = "#5a3517";

function JuiceScene({ ml, motion, presses }: { ml: number; motion: Props["motion"]; presses: number }) {
  const level = Math.min(1, ml / JUICE_CUP_ML);
  const full = ml >= JUICE_CUP_ML;
  const vars = { "--presses": presses, "--press-ms": `${PRESS_MS}ms`, "--pour-ms": `${presses * PRESS_MS + 300}ms` } as CSSProperties;
  return (
    <svg className={`juice-scene ${motion ? `is-${motion}` : ""} ${full ? "is-full" : ""}`} style={vars} viewBox="0 -18 240 178" role="img" aria-label={`榨汁机和小杯子，杯子里有 ${ml} 毫升橙汁`}>
      <defs>
        <linearGradient id="juicer-shell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#ffdcb8" />
        </linearGradient>
        <linearGradient id="juicer-steel" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9d2c8" />
          <stop offset=".45" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9beb0" />
        </linearGradient>
        <linearGradient id="juice-liquid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc24d" />
          <stop offset="1" stopColor="#f0841f" />
        </linearGradient>
        <clipPath id="juicer-body-clip"><path d="M28 80 Q26 72 36 72 H108 Q118 72 116 80 L112 136 Q111 146 100 146 H44 Q33 146 32 136 Z" /></clipPath>
        <clipPath id="juice-cup-inside"><path d="M141 104 Q139 138 148 144 Q170 149 192 144 Q201 138 199 104 Z" /></clipPath>
      </defs>

      {/* —— 榨汁机：复古圆机身 + 不锈钢锥头 + 压杆 —— */}
      <g className="juicer">
        <ellipse cx="72" cy="152" rx="54" ry="5" fill="rgba(90,53,23,.14)" />
        <rect x="14" y="22" width="16" height="112" rx="8" fill="url(#juicer-shell)" stroke={INK} strokeWidth="3" />
        <g className="juicer-body">
          <path d="M112 84 H148 Q156 84 156 92 V98 H148 V94 Q148 92 145 92 H111 Z" fill="url(#juicer-shell)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M28 80 Q26 72 36 72 H108 Q118 72 116 80 L112 136 Q111 146 100 146 H44 Q33 146 32 136 Z" fill="url(#juicer-shell)" />
          <g clipPath="url(#juicer-body-clip)">
            <rect x="20" y="130" width="110" height="20" fill="#f6a253" />
            <rect x="20" y="127" width="110" height="3" fill="#fff" opacity=".7" />
            <path d="M40 82 Q37 104 41 122" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".75" />
          </g>
          <path d="M28 80 Q26 72 36 72 H108 Q118 72 116 80 L112 136 Q111 146 100 146 H44 Q33 146 32 136 Z" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {/* 小脸：平时眯眯笑，榨汁时用力 >< */}
          <g className="juicer-face juicer-face-calm">
            <ellipse cx="62" cy="104" rx="2.8" ry="3.6" fill={INK} />
            <ellipse cx="84" cy="104" rx="2.8" ry="3.6" fill={INK} />
            <circle cx="63" cy="102.6" r="1" fill="#fff" />
            <circle cx="85" cy="102.6" r="1" fill="#fff" />
            <path d="M69 110 q4 4 8 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
          <g className="juicer-face juicer-face-push">
            <path d="M58 101 l5 3 l-5 3 M88 101 l-5 3 l5 3" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="73" cy="111" rx="3" ry="2.6" fill={INK} />
          </g>
          <ellipse cx="54" cy="112" rx="5" ry="3" fill="#ff8f8f" opacity=".55" />
          <ellipse cx="92" cy="112" rx="5" ry="3" fill="#ff8f8f" opacity=".55" />
          <ellipse cx="72" cy="72" rx="48" ry="10" fill="#fff3e2" stroke={INK} strokeWidth="3" />
          <ellipse className="juicer-pool" cx="72" cy="73" rx="39" ry="6.5" fill={ml || motion === "squeeze" ? "#ffcf6a" : "#f0dcc0"} />
          <path d="M54 72 Q58 56 72 46 Q86 56 90 72 Z" fill="url(#juicer-steel)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M72 48 L63 71 M72 48 L72 72 M72 48 L81 71" stroke="#b3a796" strokeWidth="1.6" strokeLinecap="round" />
        </g>

        {/* 半个橙子：掉到锥头上，被压扁 */}
        <g className="juicer-fruit">
          <path d="M53 62 A19 19 0 0 1 91 62 Z" fill="#f7931e" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M60 52 Q66 46 74 45" stroke="#ffc46b" strokeWidth="3" strokeLinecap="round" fill="none" />
          <ellipse cx="72" cy="62" rx="18" ry="3.4" fill="#ffd27a" stroke={INK} strokeWidth="1.6" />
        </g>
        <g className="juice-drops">
          <circle cx="56" cy="62" r="2.4" fill="#ffb53b" style={{ "--dx": "-14px", "--dy": "-12px" } as CSSProperties} />
          <circle cx="88" cy="60" r="2" fill="#ffb53b" style={{ "--dx": "14px", "--dy": "-14px" } as CSSProperties} />
          <circle cx="72" cy="56" r="1.8" fill="#ffd27a" style={{ "--dx": "2px", "--dy": "-20px" } as CSSProperties} />
        </g>

        {/* 压杆：绕后面的立柱转动 */}
        <g className="juicer-lever">
          <path d="M50 34 Q72 52 94 34 Z" fill="url(#juicer-steel)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="12" y="18" width="102" height="16" rx="8" fill="url(#juicer-shell)" stroke={INK} strokeWidth="3" />
          <path d="M22 23 H100" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
          <circle cx="114" cy="26" r="9" fill="#f6a253" stroke={INK} strokeWidth="3" />
          <circle cx="111" cy="23" r="2.4" fill="#fff" opacity=".8" />
          <circle cx="22" cy="26" r="4" fill="#f6a253" stroke={INK} strokeWidth="2" />
        </g>
      </g>

      {/* —— 可爱小圆杯 —— */}
      <g className="juice-cup">
        <ellipse cx="170" cy="152" rx="32" ry="5" fill="rgba(90,53,23,.14)" />
        <path d={CUP_PATH} fill="rgba(255,255,255,.6)" />
        <path className="juice-stream" d="M152 97 V148" fill="none" stroke="#f9a825" strokeWidth="4.5" strokeLinecap="round" />
        <g clipPath="url(#juice-cup-inside)">
          <g className="juice-liquid" style={{ transform: `translateY(${(1 - level) * CUP_DEPTH + (level ? 0 : 8)}px)` }}>
            <rect x="134" y={CUP_TOP} width="72" height={CUP_DEPTH + 10} fill="url(#juice-liquid)" />
            <path className="juice-wave" d={`M120 ${CUP_TOP} q6 -3 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 V${CUP_TOP + 6} H120 Z`} fill="#ffdb8f" />
            <circle cx="158" cy={CUP_TOP + 14} r="1.6" fill="#ffe3a6" />
            <circle cx="184" cy={CUP_TOP + 22} r="1.4" fill="#ffe3a6" />
            <circle cx="172" cy={CUP_TOP + 33} r="1.8" fill="#ffe3a6" />
          </g>
          <g className="juice-bubbles">
            <circle cx="160" cy="144" r="2" style={{ animationDelay: "0ms" } as CSSProperties} />
            <circle cx="176" cy="144" r="1.5" style={{ animationDelay: "220ms" } as CSSProperties} />
            <circle cx="188" cy="144" r="1.8" style={{ animationDelay: "420ms" } as CSSProperties} />
            <circle cx="167" cy="144" r="1.2" style={{ animationDelay: "640ms" } as CSSProperties} />
          </g>
        </g>
        {/* 刻度：每一格 50ml（一个橙子） */}
        {Array.from({ length: ORANGES_PER_CUP - 1 }, (_, index) => {
          const y = CUP_BOTTOM - ((index + 1) / ORANGES_PER_CUP) * CUP_DEPTH;
          const half = index + 1 === ORANGES_PER_CUP / 2;
          return <path key={index} d={`M${half ? 189 : 192} ${y} h${half ? 8 : 5}`} stroke="#c49a6c" strokeWidth={half ? 2 : 1.4} strokeLinecap="round" opacity=".8" />;
        })}
        {/* 杯子的小脸：满杯时开心地眯眼 */}
        {full ? (
          <g className="cup-face">
            <path d="M157 124 q3 -4 6 0 M175 124 q3 -4 6 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M165 129 q4 4 8 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g className="cup-face">
            <ellipse cx="160" cy="124" rx="2.2" ry="2.8" fill={INK} />
            <ellipse cx="178" cy="124" rx="2.2" ry="2.8" fill={INK} />
            <path d="M166 129 q3 2.5 6 0" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        )}
        <ellipse cx="153" cy="129" rx="4" ry="2.4" fill="#ff8f8f" opacity=".5" />
        <ellipse cx="185" cy="129" rx="4" ry="2.4" fill="#ff8f8f" opacity=".5" />
        <path d="M145 110 Q144 130 150 140" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none" opacity=".85" />
        <path d="M149 143.5 Q170 148 191 143.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".7" />
        <path d={CUP_PATH} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="170" cy="102" rx="32" ry="4.5" fill="rgba(255,255,255,.35)" stroke={INK} strokeWidth="3" />
        {full && (
          <g className="juice-garnish">
            <path d="M186 64 V74 Q186 80 182 84 L170 142" stroke={INK} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M186 64 V74 Q186 80 182 84 L170 142" stroke="#ff7a8a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M186 64 V74 Q186 80 182 84 L170 142" stroke="#fff" strokeWidth="4.5" strokeDasharray="5 6" strokeLinejoin="round" fill="none" />
            <circle cx="201" cy="100" r="12" fill="#ffe08a" stroke={INK} strokeWidth="2.6" />
            <circle cx="201" cy="100" r="8" fill="#f7931e" />
            <path d="M201 92 V108 M193 100 H209 M195.5 94.5 L206.5 105.5 M206.5 94.5 L195.5 105.5" stroke="#ffe08a" strokeWidth="1.3" />
            <path className="juice-sparkle" d="M218 78 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z" fill="#ffd34d" stroke={INK} strokeWidth="1.2" />
            <path className="juice-sparkle" d="M132 86 l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5 Z" fill="#ffd34d" stroke={INK} strokeWidth="1" />
          </g>
        )}
      </g>
    </svg>
  );
}

export default function JuiceStation({ state, pick, motion, presses = 1, onPick, onSqueeze, onDrink }: Props) {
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
          <JuiceScene ml={state.juiceMl} motion={motion} presses={presses} />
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
          <p className="juice-preview">{use ? <>+{use * JUICE_PER_ORANGE_ML}ml → {cupLabel(after)} · <PixelIcon name="strawberry" size={16} />+{preview.bonus}</> : "现在榨不了"}</p>
          <div className="juice-actions">
            <button type="button" className="juice-squeeze" onClick={onSqueeze} disabled={!use || motion !== null}>{motion === "squeeze" ? "榨汁中…" : `榨 ${use || pick} 个`}</button>
            <button type="button" className="juice-drink" onClick={onDrink} disabled={!now.bonus || motion !== null}>{motion === "sip" ? "咕嘟咕嘟…" : "喝掉"}</button>
          </div>
        </div>
      </div>
      <p className="juice-effect">
        {squeezeHint ? <span className="juice-warn">{squeezeHint}</span> : null}
        {state.juiceBonus
          ? <span>已攒下 <b><PixelIcon name="strawberry" size={16} />+{state.juiceBonus}</b>，下一次专注完成时一起发</span>
          : <span>{state.juiceMl ? <>现在喝：{now.text.split("🍓")[0]}<PixelIcon name="strawberry" size={16} />+{now.bonus}</> : "每个橙子榨 50ml；喝掉后下一次专注多拿草莓，满杯额外 +2"}</span>}
        {state.drunkMl > 0 && <em>已经喝了 {state.drunkMl}ml{state.cupsDrunk ? `（${state.cupsDrunk} 杯）` : ""}</em>}
      </p>
    </section>
  );
}
