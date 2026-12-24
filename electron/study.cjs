// 自习室的同步通道：和放映厅同一套 VideoTogether（同一份注入脚本 theater-bridge.js），只是不放视频。
// 自习室画面就在游戏主窗口里；这里在主窗口上挂一个看不见（0×0）、静音的视图，加载一个很轻的 B站页面（robots.txt）
// 当作 VideoTogether 的宿主，用来进房、收发聊天和“我在”信号。只在进入自习室时创建，离开就销毁，
// 所以“在自习室里”就等于“在线”，TA 那边的玩偶跟着出现、消失。
// 视图和放映厅一样：独立会话分区、沙箱、无 preload，拿不到游戏存档和任何 IPC。
const { WebContentsView, ipcMain, session } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { isBilibiliUrl, toChromeUserAgent } = require("./theater-rules.cjs");

const STUDY_PARTITION = "persist:oh-study";
// 轻量宿主页面：纯文本、没有视频和脚本，几乎不占内存。VideoTogether 在 B站域名下已经验证过能连上。
const SYNC_URL = "https://www.bilibili.com/robots.txt";
// 宿主页面加载失败或 VideoTogether 起不来时，退回放映厅验证过的 B站首页（静音）。
const FALLBACK_URL = "https://www.bilibili.com/";
const FALLBACK_AFTER_MS = 20_000;
const POLL_MS = 150; // 收消息的间隔：一起听对表要靠它，越短两边越准
// 离开时先发“再见”，留一小会儿让它发出去再关掉同步视图
const GOODBYE_GRACE_MS = 600;
const ROOM_CODE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
const VENDOR_DIR = path.join(__dirname, "vendor", "videotogether");

let scripts = null;
function loadScripts() {
  if (!scripts) {
    scripts = {
      loader: fs.readFileSync(path.join(VENDOR_DIR, "loader.website.js"), "utf8"),
      vt: fs.readFileSync(path.join(VENDOR_DIR, "vt.zh-cn.website.js"), "utf8"),
      bridge: fs.readFileSync(path.join(__dirname, "theater-bridge.js"), "utf8"),
    };
  }
  return scripts;
}

/** 自习室和放映厅用同一个码，房间名不同（见 app/study/protocol.ts 的 studyRoomCredentials）。 */
function studyRoomCredentials(code) {
  return { name: `OH-STUDY-${code}`, password: `oh-${code.toLowerCase()}-study` };
}

/** 水晶球书架上的日记本另开一间房：在球里写日记，不会让 TA 以为你坐在自习室里（见 app/study/diary.ts）。 */
function bookRoomCredentials(code) {
  return { name: `OH-BOOK-${code}`, password: `oh-${code.toLowerCase()}-book` };
}

function validConfig(value) {
  return Boolean(value && typeof value === "object" && ROOM_CODE.test(value.code) && (value.role === "master" || value.role === "member"));
}

function readConfig(file) {
  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    return validConfig(value) ? { code: value.code, role: value.role } : null;
  } catch {
    return null;
  }
}

function writeConfig(file, config) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (config) fs.writeFileSync(file, JSON.stringify(config), "utf8");
  else fs.rmSync(file, { force: true });
}

/**
 * 给游戏主窗口装上自习室同步。configFile：自习室码；theaterConfigFile：已经在放映厅配过对就直接沿用同一个码和座位。
 */
function setupStudy({ window, configFile, theaterConfigFile }) {
  const state = {
    config: readConfig(configFile) || (theaterConfigFile ? readConfig(theaterConfigFile) : null),
    room: "study",
    view: null,
    timer: null,
    polling: false,
    loadedAt: 0,
    usedFallback: false,
  };

  const send = (channel, payload) => { if (!window.isDestroyed()) window.webContents.send(channel, payload); };
  const fromGame = (event) => event.sender === window.webContents;

  const runInView = async (code) => {
    const view = state.view;
    if (!view || view.webContents.isDestroyed() || !isBilibiliUrl(view.webContents.getURL())) return null;
    try {
      return await view.webContents.executeJavaScript(code, true);
    } catch {
      return null;
    }
  };

  const pushConfig = () => {
    const credentials = state.config ? (state.room === "book" ? bookRoomCredentials : studyRoomCredentials)(state.config.code) : null;
    const payload = credentials ? { ...credentials, role: state.config.role } : null;
    return runInView(`window.__ohTheater && window.__ohTheater.configure(${JSON.stringify(payload)})`);
  };

  const inject = async () => {
    const view = state.view;
    if (!view || view.webContents.isDestroyed() || !isBilibiliUrl(view.webContents.getURL())) return;
    const { loader, vt, bridge } = loadScripts();
    try {
      await view.webContents.executeJavaScript(loader, true);
      await view.webContents.executeJavaScript(vt, true);
      await view.webContents.executeJavaScript(bridge, true);
      await pushConfig();
    } catch (error) {
      console.error("[study] 注入失败", error);
    }
  };

  const poll = async () => {
    if (state.polling || !state.view || state.view.webContents.isDestroyed()) return;
    state.polling = true;
    try {
      const raw = await runInView("window.__ohTheater ? window.__ohTheater.drain() : null");
      const next = raw && typeof raw === "object" ? raw : { role: "loading", inRoom: false, members: 0, messages: [] };
      // VideoTogether 一直没起来（宿主页面打不开之类）：换成 B站首页再试一次
      if (!state.usedFallback && next.role === "loading" && state.loadedAt && Date.now() - state.loadedAt > FALLBACK_AFTER_MS) {
        state.usedFallback = true;
        state.loadedAt = Date.now();
        state.view.webContents.loadURL(FALLBACK_URL);
      }
      send("study:state", {
        role: String(next.role),
        inRoom: Boolean(next.inRoom),
        members: Number(next.members) || 0,
        line: typeof next.line === "string" ? next.line.slice(0, 10) : "",
        messages: (Array.isArray(next.messages) ? next.messages : []).filter((item) => item && typeof item.msg === "string").map((item) => ({ msg: item.msg.slice(0, 2000) })),
      });
    } finally {
      state.polling = false;
    }
  };

  const enter = (room) => {
    if (window.isDestroyed()) return;
    if (state.view) {
      if (state.room === room) return;
      leave();
    }
    state.room = room;
    const studySession = session.fromPartition(STUDY_PARTITION);
    studySession.setUserAgent(toChromeUserAgent(studySession.getUserAgent()));
    studySession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
    const view = new WebContentsView({
      // focusOnNavigation：看不见的视图一加载就会把键盘焦点抢走，正在写日记的话字会突然打不进去
      webPreferences: { partition: STUDY_PARTITION, contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, focusOnNavigation: false },
    });
    view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
    view.webContents.setAudioMuted(true);
    view.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    // 宿主页面只允许停在 B站（VideoTogether 的成员会跟着房主的网址跳转，两边都是同一页）
    view.webContents.on("will-navigate", (event, url) => { if (!isBilibiliUrl(url)) event.preventDefault(); });
    view.webContents.on("dom-ready", () => { state.loadedAt = state.loadedAt || Date.now(); inject(); });
    window.contentView.addChildView(view);
    state.view = view;
    state.loadedAt = 0;
    state.usedFallback = false;
    state.timer = setInterval(poll, POLL_MS);
    view.webContents.loadURL(SYNC_URL);
  };

  const closeView = (view) => {
    try { if (!window.isDestroyed()) window.contentView.removeChildView(view); } catch {}
    if (!view.webContents.isDestroyed()) view.webContents.close();
  };

  /** 离开自习室：先跟 TA 说“再见”（TA 那边玩偶马上离座），再关掉同步视图。graceful=false 时直接关（窗口已经没了）。 */
  const leave = (graceful = true) => {
    clearInterval(state.timer);
    state.timer = null;
    const view = state.view;
    state.view = null;
    if (!view) return Promise.resolve();
    if (!graceful || window.isDestroyed() || view.webContents.isDestroyed() || !isBilibiliUrl(view.webContents.getURL())) {
      closeView(view);
      return Promise.resolve();
    }
    return view.webContents.executeJavaScript("window.__ohTheater && window.__ohTheater.leave ? window.__ohTheater.leave() : false", true)
      .catch(() => false)
      .then((said) => new Promise((resolve) => setTimeout(resolve, said ? GOODBYE_GRACE_MS : 0)))
      .then(() => closeView(view));
  };

  ipcMain.handle("study:init", (event) => (fromGame(event) ? { config: state.config } : null));
  ipcMain.handle("study:config", async (event, config) => {
    if (!fromGame(event) || (config !== null && !validConfig(config))) return false;
    state.config = config ? { code: config.code, role: config.role } : null;
    writeConfig(configFile, state.config);
    await pushConfig();
    return true;
  });
  ipcMain.handle("study:send", async (event, text) => {
    if (!fromGame(event) || typeof text !== "string" || !text || text.length > 2000) return false;
    return Boolean(await runInView(`window.__ohTheater ? window.__ohTheater.send(${JSON.stringify(text)}) : false`));
  });
  ipcMain.on("study:enter", (event, room) => { if (fromGame(event)) enter(room === "book" ? "book" : "study"); });
  ipcMain.on("study:leave", (event) => { if (fromGame(event)) leave(); });
  // 主窗口刷新（开发时）或关闭：同步视图跟着收掉，TA 那边看到你离开
  window.webContents.on("did-start-navigation", (details, _url, isInPlace, isMainFrame) => {
    const mainFrame = details && typeof details.isMainFrame === "boolean" ? details.isMainFrame : isMainFrame;
    const sameDocument = details && typeof details.isSameDocument === "boolean" ? details.isSameDocument : isInPlace;
    if (mainFrame && !sameDocument) leave(false);
  });
  // 关窗口时还在自习室：顺手发一句“再见”（不拦着关窗口，免得挡住退出和安装更新；没发出去的话 TA 那边 10 秒内也会看到你离开）
  window.on("close", () => {
    const view = state.view;
    if (view && !view.webContents.isDestroyed() && isBilibiliUrl(view.webContents.getURL())) {
      view.webContents.executeJavaScript("window.__ohTheater && window.__ohTheater.leave && window.__ohTheater.leave()", true).catch(() => {});
    }
  });
  window.on("closed", () => leave(false));
}

module.exports = { setupStudy, studyRoomCredentials, bookRoomCredentials, STUDY_PARTITION, SYNC_URL };
