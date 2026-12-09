import { useEffect, useState, type FormEvent } from "react";
import type { NeteaseAccount, NeteasePlaylist, Playlist } from "./music";

function message(error: unknown) {
  return error instanceof Error ? error.message.replace(/^.*?: Error: /, "") : "网易云请求失败，请重试";
}

export default function NeteaseShelf({ api, onSelect, onLogout }: {
  api: NeteaseAccount;
  onSelect: (playlist: Playlist | null) => void;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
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
    if (!open) return;
    let cancelled = false;
    void api.status().then((account) => {
      if (!cancelled) setNickname(account?.nickname ?? "");
    }).catch((error: unknown) => {
      if (!cancelled) setNotice(message(error));
    });
    return () => { cancelled = true; };
  }, [api, open]);

  useEffect(() => {
    if (!open || !nickname) return;
    let cancelled = false;
    void api.playlists().then((playlists) => {
      if (!cancelled) setLists(playlists);
    }).catch((error: unknown) => {
      if (!cancelled) setNotice(message(error));
    });
    return () => { cancelled = true; };
  }, [api, nickname, open]);

  useEffect(() => {
    if (!open || !qrImage) return;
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
  }, [api, open, qrImage]);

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

  return (
    <details className="netease-shelf" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>网易云音乐</summary>
      <div className="netease-shelf-panel">
        {nickname ? <>
          <div className="netease-shelf-row">
            <span>{nickname}</span>
            <button type="button" disabled={busy} onClick={showDefault}>默认唱片</button>
            <button type="button" disabled={busy} onClick={() => void run(async () => setLists(await api.playlists()))}>刷新歌单</button>
            <button type="button" disabled={busy} onClick={() => void run(async () => {
              await api.logout();
              setNickname("");
              setLists([]);
              showDefault();
              onLogout();
            })}>退出登录</button>
          </div>
          <label className="netease-shelf-row">
            我的歌单
            <select value={listId} disabled={busy || !lists.length} onChange={(event) => {
              const next = event.currentTarget.value;
              if (!next) { showDefault(); return; }
              void run(async () => {
                onSelect(await api.tracks(Number(next)));
                setListId(next);
                setResult(null);
              });
            }}>
              <option value="">选择歌单</option>
              {lists.map((list) => <option key={list.id} value={list.id}>{list.name}（{list.trackCount}）</option>)}
            </select>
          </label>
          <form className="netease-shelf-row" onSubmit={submit}>
            <input type="search" aria-label="搜索网易云歌曲" placeholder="搜索歌名或歌手" maxLength={100} value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
            <button type="submit" disabled={busy || !query.trim()}>搜索</button>
          </form>
          {result && (result.page > 0 || result.more) && <div className="netease-shelf-row" aria-label="歌曲搜索分页">
            <button type="button" disabled={busy || result.page === 0} onClick={() => void search(result.query, result.page - 1)}>上一页</button>
            <span>第 {result.page + 1} 页</span>
            <button type="button" disabled={busy || !result.more} onClick={() => void search(result.query, result.page + 1)}>下一页</button>
          </div>}
        </> : <>
          <button type="button" disabled={busy} onClick={() => void run(async () => {
            setQrImage("");
            setQrStatus("");
            setQrImage(await api.beginLogin());
          })}>{qrImage ? "换一个二维码" : "扫码登录网易云"}</button>
          {qrImage && <img className="netease-qr" src={qrImage} alt="网易云音乐扫码登录二维码" width={144} height={144} />}
          {qrStatus && <span role="status">{qrStatus}</span>}
        </>}
        {notice && <span role="status">{notice}</span>}
      </div>
    </details>
  );
}
