import { useEffect, useEffectEvent, useRef } from "react";
import type { StudyBridge } from "../study/StudyRoom";
import type { StudyConfig } from "../study/protocol";
import type { ListenFrame } from "../study/listen";
import { createDiaryLink, diaryLines, DIARY_STORAGE_KEY, eraseLine, normalizeBook, readLines, readShelf, shelfCode, writeHand, writeLine, type DiaryBook, type GlobeSpot } from "../study/diary";

export type DiaryStorage = { load: (key: string) => string | null; save: (key: string, value: string) => void };
type Options = { active: boolean; bridge?: StudyBridge; storage: DiaryStorage; post: (message: Record<string, unknown>) => void; /** 一起听也走这条线 */ listen: { peer: (lead: boolean) => void; gone: () => void; handle: (frame: ListenFrame) => void } };

/** 进球以后先让画面顺下来，再去连对方 */
const CONNECT_AFTER_MS = 3500;

/** 书架上的日记本：存在这台电脑上，两个人都在水晶球里时实时同步；两个人走到哪也走同一条加密的线 */
export function useGlobeDiary({ active, bridge, storage, post, listen }: Options) {
  const config = useRef<StudyConfig | null>(null);
  const book = useRef<DiaryBook | null>(null);
  const link = useRef<ReturnType<typeof createDiaryLink> | null>(null);
  const state = useRef("solo");
  const bookOpen = useRef(false);
  const spot = useRef<GlobeSpot | null>(null);

  const show = () => {
    if (!book.current) return;
    const ink = config.current?.role === "member" ? "b" as const : "a" as const;
    post({ t: "diary", ink, link: state.current, lines: diaryLines(book.current, ink) });
  };
  const keep = (next: DiaryBook) => {
    if (next === book.current) return;
    book.current = next;
    const shelf = readShelf(storage.load(DIARY_STORAGE_KEY));
    shelf.books[shelfCode(config.current)] = next;
    storage.save(DIARY_STORAGE_KEY, JSON.stringify(shelf));
  };
  const setLink = (next: string) => {
    if (state.current === next) return;
    state.current = next;
    post({ t: "link", link: next });
  };

  const begin = useEffectEvent((found: StudyConfig | null) => {
    config.current = found;
    book.current = normalizeBook(readShelf(storage.load(DIARY_STORAGE_KEY)).books[shelfCode(found)]);
    state.current = found ? "connecting" : "solo";
    show();
  });
  const connect = useEffectEvent(() => createDiaryLink({
    send: (text) => { void bridge?.send(text); },
    book: () => book.current!,
    onBook: (next) => { keep(next); show(); },
    onPen: (text, open) => post({ t: "pen", text, open }),
    onHand: (from, count, strokes) => post({ t: "hand", from, count, s: strokes }),
    onSpot: (at) => post({ t: "mate", at }),
    onListen: (frame) => listen.handle(frame),
    onPeer: () => listen.peer(config.current?.role === "master"),
    onGone: () => listen.gone(),
  }));
  const hide = useEffectEvent(() => { post({ t: "mate", at: null }); listen.gone(); });
  const update = useEffectEvent((next: string) => setLink(next));

  useEffect(() => {
    if (!active) return;
    let gone = false;
    let stop: (() => void) | undefined;
    void Promise.resolve(bridge?.init()).catch(() => null).then((answer) => {
      if (gone) return;
      const found = answer?.config ?? null;
      begin(found);
      if (!found || !bridge) return;
      const timer = window.setTimeout(() => {
        const line = connect();
        link.current = line;
        line.pen("", bookOpen.current);
        line.at(spot.current);
        const off = bridge.onState((status) => {
          for (const { msg } of status.messages) line.handle(msg);
          if (!status.inRoom) { update("connecting"); return; }
          if (status.members < 2) line.lost();
          line.tick();
          update(line.together ? "together" : "waiting");
        });
        bridge.enter("book");
        stop = () => { off(); line.close(); link.current = null; hide(); bridge.leave(); };
      }, CONNECT_AFTER_MS);
      stop = () => window.clearTimeout(timer);
    });
    return () => { gone = true; stop?.(); };
  }, [active, bridge]);

  return {
    /** 我走到哪了 */
    here(at: GlobeSpot | null) { spot.current = at; link.current?.at(at); },
    listen(frame: ListenFrame) { link.current?.listen(frame); },
    /** 球里写字：done 是写完一句 */
    write(text: string, done: boolean) {
      if (!book.current) return;
      if (!done) { link.current?.pen(text, bookOpen.current); return; }
      const next = writeLine(book.current, text, Date.now());
      const wrote = next !== book.current;
      keep(next);
      if (wrote) link.current?.wrote();
      show();
    },
    /** 正在手写的几笔，让对方跟着看到 */
    hand(from: number, count: number, strokes: string) { link.current?.hand(from, count, strokes); },
    /** 手写完一句 */
    writeHand(strokes: string) {
      if (!book.current) return;
      const { book: next, parts } = writeHand(book.current, strokes, Date.now());
      keep(next);
      if (parts) link.current?.wrote(parts);
      show();
    },
    /** 看过对方的这几句了 */
    read(ids: string[]) {
      if (!book.current) return;
      const { book: next, count } = readLines(book.current, ids, Date.now());
      if (!count) return;
      keep(next);
      link.current?.saw(count);
      show();
    },
    erase(id: string) {
      if (!book.current) return;
      const next = eraseLine(book.current, id, Date.now());
      const wrote = next !== book.current;
      keep(next);
      if (wrote) link.current?.wrote();
      show();
    },
    opened(on: boolean) { bookOpen.current = on; link.current?.pen("", on); },
  };
}
