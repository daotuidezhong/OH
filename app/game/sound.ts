// Small effects, all meant to sit under the music. Most are synthesised; water, door and register are CC0
// recordings credited in public/game/sounds/CREDITS.md.
export type SoundName = "step" | "plant" | "water" | "harvest" | "buy" | "door" | "chime" | "purr";

const EFFECTS_VOLUME = .3;

let context: AudioContext | null = null;
let output: GainNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = true;

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

function getOutput() {
  if (!context || !output || !noise) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = EFFECTS_VOLUME;
    output.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  }
  if (context.state === "suspended") void context.resume();
  return { audio: context, target: output, noise };
}

function envelope(audio: AudioContext, target: AudioNode, at: number, peak: number, length: number) {
  const gain = audio.createGain();
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + Math.min(.02, length / 4));
  gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  gain.connect(target);
  return gain;
}

function tone(frequency: number, delay: number, length: number, peak: number, slideTo = frequency) {
  const { audio, target } = getOutput();
  const at = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, at);
  oscillator.frequency.exponentialRampToValueAtTime(slideTo, at + length);
  oscillator.connect(envelope(audio, target, at, peak, length));
  oscillator.start(at);
  oscillator.stop(at + length + .02);
}

function hiss(filter: BiquadFilterType, frequency: number, delay: number, length: number, peak: number) {
  const { audio, target, noise: buffer } = getOutput();
  const at = audio.currentTime + delay;
  const source = audio.createBufferSource();
  const shape = audio.createBiquadFilter();
  source.buffer = buffer;
  shape.type = filter;
  shape.frequency.value = frequency;
  source.connect(shape);
  shape.connect(envelope(audio, target, at, peak, length));
  source.start(at, Math.random() * .4);
  source.stop(at + length + .02);
}

const samples = new Map<string, Promise<AudioBuffer>>();

function sample(file: string, volume: number) {
  const { audio, target } = getOutput();
  let loading = samples.get(file);
  if (!loading) {
    loading = fetch(`/game/sounds/${file}.wav`)
      .then((response) => { if (!response.ok) throw new Error(`Missing sound: ${file}`); return response.arrayBuffer(); })
      .then((data) => audio.decodeAudioData(data));
    samples.set(file, loading);
  }
  loading.then((buffer) => {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain).connect(target);
    source.start();
  }).catch(() => samples.delete(file)); // Stay quiet this time and try loading again on the next play.
}

const SOUNDS: Record<SoundName, () => void> = {
  step: () => hiss("lowpass", 420, 0, .06, .16),
  plant: () => { hiss("lowpass", 700, 0, .12, .3); tone(220, .05, .12, .2, 150); },
  water: () => sample("water", .5),
  harvest: () => [523, 659, 784].forEach((note, index) => tone(note, index * .08, .16, .2)),
  buy: () => sample("register", .35),
  door: () => sample("door", .35),
  chime: () => { tone(988, 0, .08, .18); tone(1319, .08, .2, .18); },
  purr: () => { for (let index = 0; index < 22; index += 1) hiss("lowpass", index % 14 < 7 ? 190 : 150, index * .06, .05, .5); },
};

export function playSound(name: SoundName) {
  // A cat may stroll before the first click; browsers only allow sound after one.
  if (!enabled || typeof AudioContext === "undefined" || !navigator.userActivation?.hasBeenActive) return;
  SOUNDS[name]();
}
