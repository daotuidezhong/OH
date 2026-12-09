// 自习室里的小提示音：用 Web Audio 现场合成，不用带音频文件。
// arrive：有人进门时的“叮—咚”；pat：拍一拍时两下轻轻的“噗噗”。

export type StudySound = "arrive" | "pat";

let context: AudioContext | null = null;

function audio() {
  if (typeof window === "undefined" || typeof window.AudioContext !== "function") return null;
  if (!context) context = new window.AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

function tone(ctx: AudioContext, at: number, { freq, to = freq, length, volume, type = "sine" }: { freq: number; to?: number; length: number; volume: number; type?: OscillatorType }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.6);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

export function playStudySound(kind: StudySound) {
  try {
    const ctx = audio();
    if (!ctx) return;
    const now = ctx.currentTime + 0.02;
    if (kind === "arrive") {
      // 门铃似的两个音：E6 → C6，各带一点八度泛音，听起来像小铃铛
      for (const [offset, freq] of [[0, 1318.5], [0.22, 1046.5]] as const) {
        tone(ctx, now + offset, { freq, length: 0.9, volume: 0.16 });
        tone(ctx, now + offset, { freq: freq * 2, length: 0.45, volume: 0.04 });
      }
    } else {
      // 拍一拍：两下往下滑的短音，像轻轻拍了两下
      tone(ctx, now, { freq: 620, to: 260, length: 0.14, volume: 0.28, type: "triangle" });
      tone(ctx, now + 0.13, { freq: 700, to: 300, length: 0.16, volume: 0.24, type: "triangle" });
    }
  } catch {
    // 没有声卡、浏览器不让放声音：安静地跳过
  }
}
