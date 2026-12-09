// 自习室里的小提示音：用 Web Audio 现场合成，不用带音频文件。
// arrive：有人进门时一声软软的“喵～”；pat：拍一拍时小猪“哼哼”两声。
// 做法都是“嗓子 + 嘴型”：锯齿波当嗓子（音高按曲线走），几个带通滤波器当嘴型（共振峰随时间变），再套一个音量包络。

export type StudySound = "arrive" | "pat";

type Point = readonly [time: number, value: number];

let context: AudioContext | null = null;

function audio() {
  if (typeof window === "undefined" || typeof window.AudioContext !== "function") return null;
  if (!context) context = new window.AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

/** 让一个参数按 [时间, 数值] 的折线走（时间从 at 开始算） */
function follow(param: AudioParam, at: number, points: readonly Point[]) {
  param.setValueAtTime(points[0][1], at + points[0][0]);
  for (const [time, value] of points.slice(1)) param.linearRampToValueAtTime(value, at + time);
}

type Voice = {
  length: number;
  /** 音高曲线（赫兹） */
  pitch: readonly Point[];
  /** 共振峰：每个是 [频率曲线, Q, 音量] */
  formants: readonly (readonly [freq: readonly Point[], q: number, gain: number])[];
  /** 音量包络 */
  volume: readonly Point[];
  /** 颤音：[频率, 深度（赫兹）] */
  vibrato?: readonly [rate: number, depth: number];
  /** 声音“毛糙”的颤动：[频率, 深浅 0~1]，小猪哼哼的呼噜感靠它 */
  rumble?: readonly [rate: number, depth: number];
};

function voice(ctx: BaseAudioContext, at: number, spec: Voice, out: AudioNode) {
  const end = at + spec.length + 0.05;
  const throat = ctx.createOscillator();
  throat.type = "sawtooth";
  follow(throat.frequency, at, spec.pitch);
  if (spec.vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = spec.vibrato[0];
    depth.gain.value = spec.vibrato[1];
    lfo.connect(depth).connect(throat.frequency);
    lfo.start(at);
    lfo.stop(end);
  }
  const envelope = ctx.createGain();
  envelope.gain.value = 0;
  follow(envelope.gain, at, spec.volume);
  let body: AudioNode = envelope;
  if (spec.rumble) {
    const shake = ctx.createGain();
    shake.gain.value = 1 - spec.rumble[1];
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.type = "triangle";
    lfo.frequency.value = spec.rumble[0];
    depth.gain.value = spec.rumble[1];
    lfo.connect(depth).connect(shake.gain);
    lfo.start(at);
    lfo.stop(end);
    envelope.connect(shake);
    body = shake;
  }
  // 太尖的高频削掉一点，听起来软
  const soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 5200;
  soft.connect(out);
  for (const [freq, q, gain] of spec.formants) {
    const mouth = ctx.createBiquadFilter();
    mouth.type = "bandpass";
    mouth.Q.value = q;
    follow(mouth.frequency, at, freq);
    const level = ctx.createGain();
    level.gain.value = gain;
    throat.connect(mouth).connect(level).connect(envelope);
  }
  body.connect(soft);
  throat.start(at);
  throat.stop(end);
}

/** 小猫“喵～”：音高先往上挑再落下；嘴型从“咪”（窄）张到“啊”再收成“呜” */
function meow(ctx: BaseAudioContext, at: number, out: AudioNode) {
  voice(ctx, at, {
    length: 0.62,
    pitch: [[0, 620], [0.12, 880], [0.3, 820], [0.62, 520]],
    formants: [
      [[[0, 420], [0.14, 950], [0.38, 820], [0.62, 520]], 6, 1.2],
      [[[0, 2600], [0.14, 1700], [0.38, 1250], [0.62, 950]], 9, 0.9],
      [[[0, 3600], [0.3, 3000], [0.62, 2700]], 12, 0.35],
    ],
    volume: [[0, 0], [0.05, 0.55], [0.3, 0.5], [0.5, 0.28], [0.62, 0]],
    vibrato: [6, 14],
  }, out);
}

/** 小猪“哼哼”：两声短短的鼻音，音高往下掉，带一点呼噜的颤；第二声稍高一点更可爱 */
function oink(ctx: BaseAudioContext, at: number, out: AudioNode) {
  for (const [offset, lift] of [[0, 1], [0.2, 1.12]] as const) {
    voice(ctx, at + offset, {
      length: 0.16,
      pitch: [[0, 430 * lift], [0.05, 360 * lift], [0.16, 250 * lift]],
      formants: [
        [[[0, 900], [0.16, 700]], 4, 1.3],
        [[[0, 1700], [0.16, 1400]], 7, 0.7],
        [[[0, 300], [0.16, 260]], 3, 0.5],
      ],
      volume: [[0, 0], [0.015, 0.75], [0.08, 0.55], [0.16, 0]],
      rumble: [48, 0.55],
    }, out);
  }
}

/** 把一种提示音排到 ctx 的 at 时刻（也给离线渲染、试听用） */
export function scheduleStudySound(ctx: BaseAudioContext, kind: StudySound, at: number, out: AudioNode = ctx.destination) {
  const master = ctx.createGain();
  master.gain.value = kind === "arrive" ? 1 : 1.3;
  master.connect(out);
  if (kind === "arrive") meow(ctx, at, master);
  else oink(ctx, at, master);
}

export function playStudySound(kind: StudySound) {
  try {
    const ctx = audio();
    if (!ctx) return;
    scheduleStudySound(ctx, kind, ctx.currentTime + 0.02);
  } catch {
    // 没有声卡、浏览器不让放声音：安静地跳过
  }
}
