// 自习室里的提示音：有人进门、离开时小猪“哼哼”，拍一拍时小猫“喵”。
// 音频是 Freesound 上 CC0（公有领域）的录音剪出来的短片段，出处见 public/study/sounds/CREDITS.md。

export type StudySound = "door" | "pat";

export const STUDY_SOUNDS: Record<StudySound, { src: string; volume: number }> = {
  door: { src: "/study/sounds/oink.mp3", volume: 0.85 },
  pat: { src: "/study/sounds/meow.mp3", volume: 0.8 },
};

const loaded: Partial<Record<StudySound, HTMLAudioElement>> = {};

/** 先把声音载进来，第一次响的时候不用等 */
export function preloadStudySounds() {
  if (typeof window === "undefined" || typeof Audio !== "function") return;
  for (const kind of Object.keys(STUDY_SOUNDS) as StudySound[]) {
    if (loaded[kind]) continue;
    const audio = new Audio(STUDY_SOUNDS[kind].src);
    audio.preload = "auto";
    audio.volume = STUDY_SOUNDS[kind].volume;
    loaded[kind] = audio;
  }
}

export function playStudySound(kind: StudySound) {
  try {
    preloadStudySounds();
    const base = loaded[kind];
    if (!base) return;
    // 连着拍两下也要都响：每次用一份拷贝放
    const audio = base.cloneNode() as HTMLAudioElement;
    audio.volume = STUDY_SOUNDS[kind].volume;
    void audio.play().catch(() => undefined);
  } catch {
    // 没有声卡、不让放声音：安静地跳过
  }
}
