import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import type { MusicLink, MusicNow, MusicTiming } from "../study/StudyRoom";
import { createListen, type ListenFrame, type TuneAction } from "../study/listen";
import type { MusicSignal } from "../study/protocol";

type GlobeTrack = { id: number; name: string; artist: string; cover: string; duration: number };
type Options = {
  post: (message: Record<string, unknown>) => void;
  send: RefObject<(frame: ListenFrame) => void>;
  now: () => MusicNow;
  onSignal: (signal: MusicSignal, timing: MusicTiming) => Promise<string>;
  onClock: (sample: { trackId: number; positionMs: number; at: number; rtt: number }) => number | null;
  register: (send: MusicLink | null) => void;
  /** 对方在换唱片：我这边正在响的先停下来，新歌的地址提前去取 */
  onHush: (trackId: number) => void;
  /** 换到一半没下文了：把背景音乐还回来 */
  onAbandon: () => void;
  find: (trackId: number) => Promise<GlobeTrack | null>;
};

function createGlobeListen(live: RefObject<Options>) {
  const post = (message: Record<string, unknown>) => live.current.post(message);
  let lead = false;
  /** 小屋自带的老唱片（或八音盒）正在我这边响 */
  let own = false;
  /** 跟着换的是哪一首；报过歌名就不再报第二遍 */
  let swapping = 0;
  let told = 0;
  const note = (text: string) => { if (text) post({ t: "note", text }); };
  const listen = createListen({
    send: (frame) => live.current.send.current(frame),
    lead: () => lead,
    getNow: () => live.current.now(),
    tunePlaying: () => own,
    onSignal: (signal, timing) => live.current.onSignal(signal, timing),
    onClock: (sample) => live.current.onClock(sample),
    onSwap(trackId) {
      own = false;
      swapping = trackId;
      told = 0;
      live.current.onHush(trackId);
      void live.current.find(trackId).catch(() => null).then((track) => {
        if (!track || swapping !== trackId) return;
        told = trackId;
        post({ t: "swap", track });
        note(`TA 换上了《${track.name}》`);
      });
    },
    onSwapLost() {
      post({ t: "fail", id: swapping });
      swapping = 0;
      live.current.onAbandon();
    },
    onTune: (frame) => { swapping = 0; post({ t: "tune", a: frame.a, i: frame.i, p: frame.p }); },
    onSaid(signal, said, swapped) {
      const silent = !live.current.now().playing;
      if (swapped && silent) {
        post({ t: "fail", id: swapping });
        if (signal.playing) live.current.onAbandon();
      }
      swapping = 0;
      if (!signal.playing || silent || told !== signal.trackId) note(said);
    },
  });
  return {
    peer(isLead: boolean) {
      lead = isLead;
      listen.begin();
      live.current.register((signal) => listen.signal(signal));
      // 自带的老唱片正响着的话，让球里报一声放到哪了
      post({ t: "tune", a: "ask" });
    },
    gone() { live.current.register(null); listen.end(); },
    handle: (frame: ListenFrame) => listen.handle(frame),
    tick: () => listen.tick(),
    swap(trackId: number) { swapping = 0; own = false; listen.swap(trackId); },
    failed(trackId: number) { listen.signal({ type: "pause", playing: false, trackId, positionMs: 0 }); },
    own(on: boolean) { own = on; },
    tune(action: TuneAction, index: number, positionMs: number) { swapping = 0; listen.tune(action, index, positionMs); },
  };
}

/** 水晶球里的一起听：对方换唱片、放、停，我这边的唱片机都跟着 */
export function useGlobeListen(options: Options) {
  const live = useRef(options);
  const held = useRef<ReturnType<typeof createGlobeListen> | null>(null);
  useEffect(() => { live.current = options; });
  const tick = useEffectEvent(() => held.current?.tick());
  useEffect(() => {
    held.current = createGlobeListen(live);
    const timer = window.setInterval(() => tick(), 250);
    return () => window.clearInterval(timer);
  }, []);
  return {
    peer: (lead: boolean) => held.current?.peer(lead),
    gone: () => held.current?.gone(),
    handle: (frame: ListenFrame) => held.current?.handle(frame),
    swap: (trackId: number) => held.current?.swap(trackId),
    failed: (trackId: number) => held.current?.failed(trackId),
    own: (on: boolean) => held.current?.own(on),
    tune: (action: TuneAction, index: number, positionMs: number) => held.current?.tune(action, index, positionMs),
  };
}
