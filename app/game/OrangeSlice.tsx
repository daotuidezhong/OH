// 橙子切面（休息时是青柠）：橙子钟小舞台的背景，像太阳一样从地平线后面升起来
export default function OrangeSlice({ lime = false }: { lime?: boolean }) {
  const rind = lime ? "#7dbb4f" : "#f08a2c";
  const rindDark = lime ? "#5a9a3a" : "#d96a1c";
  const pith = lime ? "#f3f8dc" : "#fff3dc";
  const flesh = lime ? "#bfe07a" : "#ffb347";
  const fleshLight = lime ? "#dbef9e" : "#ffd27a";
  const segments = 10;
  return <svg className="orange-slice" viewBox="-100 -100 200 200" aria-hidden="true">
    <circle r="98" fill={rindDark} />
    <circle r="93" fill={rind} />
    <circle r="84" fill={pith} />
    {Array.from({ length: segments }, (_, index) => {
      const a0 = (index / segments) * Math.PI * 2 + 0.05;
      const a1 = ((index + 1) / segments) * Math.PI * 2 - 0.05;
      const r = 78;
      const inner = 9;
      const p = (angle: number, radius: number) => `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`;
      return <g key={index}>
        <path d={`M${p(a0, inner)} L${p(a0, r)} A${r} ${r} 0 0 1 ${p(a1, r)} L${p(a1, inner)} Z`} fill={flesh} />
        {/* 每瓣里一道亮一点的果肉纹 */}
        <path d={`M${p((a0 + a1) / 2, 22)} L${p((a0 + a1) / 2, 64)}`} stroke={fleshLight} strokeWidth="5" strokeLinecap="round" />
      </g>;
    })}
    <circle r="7" fill={pith} />
  </svg>;
}
