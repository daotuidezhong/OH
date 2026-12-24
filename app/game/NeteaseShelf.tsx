import { useEffect, useState, type FormEvent } from "react";
import type { NeteaseAccount, NeteasePlaylist, Playlist } from "./music";

export function message(error: unknown) {
  return error instanceof Error ? error.message.replace(/^.*?: Error: /, "") : "网易云请求失败，请重试";
}

export default function NeteaseShelf({ api, onSelect, onLogout }: {
  api: NeteaseAccount;
  onSelect: (playlist: Playlist | null) => void;
  onLogout: () => void;
}) {
  const [nickname, setNickname] = useState("");
  const [qrImage, setQrImage] = useState("");
  const [qrStatus, setQrStatus] = useState("");
  const [lists, setLists] = useState<NeteasePlaylist[]>([]);
  const [listId, setListId] = useState("");
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ query: string; page: number; more: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    void api.status().then((account) => {
      if (!cancelled) setNickname(account?.nickname ?? "");
    }).catch((error: unknown) => {
      if (!cancelled) setNotice(message(error));
    });
    return () => { cancelled = true; };
  }, [api]);

  useEffect(() => {
    if (!nickname) return;
    let cancelled = false;
    void api.playlists().then((playlists) => {
      if (!cancelled) setLists(playlists);
    }).catch((error: unknown) => {
      if (!cancelled) setNotice(message(error));
    });
    return () => { cancelled = true; };
  }, [api, nickname]);

  useEffect(() => {
    if (!qrImage) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const status = await api.checkLogin();
        if (cancelled) return;
        if (status.code === 803) {
          setNickname(status.nickname);
          setQrImage("");
          setQrStatus("");
        } else if (status.code === 800) {
          setQrImage("");
          setQrStatus("二维码已过期，请重新生成。");
        } else {
          setQrStatus(status.code === 802 ? "已扫码，请在网易云音乐 App 确认。" : "请用网易云音乐 App 扫码。");
          timer = setTimeout(poll, 2000);
        }
      } catch (error) {
        if (!cancelled) {
          setQrImage("");
          setQrStatus("");
          setNotice(message(error));
        }
      }
    }
    timer = setTimeout(poll, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [api, qrImage]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    try { await action(); }
    catch (error) { setNotice(message(error)); }
    finally { setBusy(false); }
  }

  function showDefault() {
    setListId("");
    setResult(null);
    setNotice("");
    onSelect(null);
  }

  function search(keywords: string, page: number) {
    return run(async () => {
      const { playlist, more } = await api.search(keywords, page);
      onSelect(playlist);
      setListId("");
      setResult({ query: keywords, page, more });
      if (!playlist.tracks.length) setNotice("没有找到匹配的歌曲。");
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const keywords = query.trim();
    if (keywords) void search(keywords, 0);
  }

  function openList(id: string) {
    if (!id) { showDefault(); return; }
    void run(async () => {
      onSelect(await api.tracks(Number(id)));
      setListId(id);
      setResult(null);
    });
  }

  // 唱片来源条：没登录时是一张“扫码登录”的小卡片；登录后是头像、一排歌单标签和搜索框
  if (!nickname) {
    return <section className="netease-shelf is-guest" aria-label="网易云音乐">
      <span className="netease-badge" aria-hidden="true">♫</span>
      <div className="netease-copy"><b>网易云音乐</b><small>扫码登录，听你自己的歌单、搜索想听的歌</small></div>
      <button type="button" className="netease-primary" disabled={busy} onClick={() => void run(async () => {
        setQrImage("");
        setQrStatus("");
        setQrImage(await api.beginLogin());
      })}>{qrImage ? "换一个二维码" : "扫码登录"}</button>
      {qrImage && <div className="netease-qr-card">
        <img className="netease-qr" src={qrImage} alt="网易云音乐扫码登录二维码" width={132} height={132} />
        <span role="status">{qrStatus || "请用网易云音乐 App 扫码"}</span>
      </div>}
      {notice && <span className="netease-notice" role="status">{notice}</span>}
    </section>;
  }

  return <section className="netease-shelf" aria-label="网易云音乐">
    <div className="netease-top">
      <span className="netease-avatar" aria-hidden="true">{nickname.slice(0, 1)}</span>
      <div className="netease-copy"><b>{nickname}</b><small>网易云音乐</small></div>
      <form className="netease-search" onSubmit={submit} role="search">
        <input type="search" aria-label="搜索网易云歌曲" placeholder="搜歌名或歌手" maxLength={100} value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
        <button type="submit" disabled={busy || !query.trim()} aria-label="搜索">搜索</button>
      </form>
      <button type="button" className="netease-quiet" disabled={busy} onClick={() => void run(async () => {
        // 歌单列表和正在看的这张歌单都重新取一遍（平时切歌单会用十分钟内取过的）
        const [next, current] = await Promise.all([api.playlists(), listId ? api.tracks(Number(listId), true) : Promise.resolve(null)]);
        setLists(next);
        if (current) onSelect(current);
      })} aria-label="刷新歌单">刷新</button>
      <button type="button" className="netease-quiet" disabled={busy} onClick={() => void run(async () => {
        await api.logout();
        setNickname("");
        setLists([]);
        showDefault();
        onLogout();
      })}>退出</button>
    </div>
    <div className="netease-lists" role="tablist" aria-label="我的歌单">
      <button type="button" role="tab" aria-selected={!listId && !result} className={!listId && !result ? "active" : ""} disabled={busy} onClick={showDefault}>默认唱片</button>
      {result && <button type="button" role="tab" aria-selected className="active is-search">搜索：{result.query}</button>}
      {lists.map((list) => <button type="button" role="tab" key={list.id} aria-selected={listId === String(list.id)} className={listId === String(list.id) ? "active" : ""} disabled={busy} onClick={() => openList(String(list.id))}>
        {list.name}<i>{list.trackCount}</i>
      </button>)}
    </div>
    {result && (result.page > 0 || result.more) && <div className="netease-pages" aria-label="歌曲搜索分页">
      <button type="button" disabled={busy || result.page === 0} onClick={() => void search(result.query, result.page - 1)}>上一页</button>
      <span>第 {result.page + 1} 页</span>
      <button type="button" disabled={busy || !result.more} onClick={() => void search(result.query, result.page + 1)}>下一页</button>
    </div>}
    {(busy || notice) && <span className="netease-notice" role="status">{busy ? "正在翻唱片…" : notice}</span>}
  </section>;
}
