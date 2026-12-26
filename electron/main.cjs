const { app, BrowserWindow, dialog, ipcMain, nativeImage, net, Notification, protocol, safeStorage, screen } = require("electron");
const { autoUpdater } = require("electron-updater");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { createNeteaseAccount, loadDesktopPlaylist } = require("./netease.cjs");
const { createStorage } = require("./storage.cjs");
const { openTheaterTestPair, openTheaterWindow } = require("./theater.cjs");
const { setupStudy } = require("./study.cjs");
const { createLock } = require("./lock.cjs");
const { isAudioFile, serveAudio } = require("./media-range.cjs");

app.setName("OH");
// 放映室测试模式：使用单独的数据目录（也不与已安装的 OH 抢单实例锁），点小电视会打开 A、B 两个放映室窗口。
const theaterTestMode = process.argv.includes("--theater-test");
if (theaterTestMode) app.setPath("userData", path.join(app.getPath("appData"), "OH-theater-test"));
const WINDOWS_APP_ID = app.isPackaged
  ? "com.berryworkout.island.desktop.v2"
  : "com.berryworkout.island.development";
app.setAppUserModelId(WINDOWS_APP_ID);

const singleInstance = app.requestSingleInstanceLock();
/** 密码页开门动画的时长（见 desktop/lock.css） */
const LOCK_OPENING_MS = 950;
let mainWindow = null;
if (!singleInstance) app.quit();
app.on("second-instance", () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
});

protocol.registerSchemesAsPrivileged([{
  scheme: "berry",
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
}]);

if (singleInstance) app.whenReady().then(() => {
  const root = app.isPackaged
    ? path.join(process.resourcesPath, "desktop-dist")
    : path.join(__dirname, "../desktop-dist");
  const userDataRoot = app.getPath("userData");
  const journalPhotosDirectory = path.join(userDataRoot, "journal-photos");
  // The wall photo board was replaced by the planner; its photos are no longer kept.
  fs.rmSync(path.join(userDataRoot, "photo-board-photos"), { recursive: true, force: true });

  // 密码对了才给看小屋；没对之前，要首页也只给密码页
  const lock = createLock();
  protocol.handle("berry", async (request) => {
    const url = new URL(request.url);
    const pathname = decodeURIComponent(url.pathname);
    if (url.hostname === "journal-photo") {
      const name = path.basename(pathname);
      const file = path.join(journalPhotosDirectory, name);
      if (!/^journal-[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$/i.test(name) || !fs.existsSync(file)) return new Response("Not found", { status: 404 });
      return net.fetch(pathToFileURL(file).toString());
    }
    if (pathname === "/api/netease-playlist") {
      return Response.json(await loadDesktopPlaylist(root, net.fetch), { headers: { "Cache-Control": "no-store, max-age=0" } });
    }
    const wanted = pathname === "/" ? "/index.html" : pathname;
    const file = path.resolve(root, `.${!lock.open && /\.html$/i.test(wanted) ? "/lock.html" : wanted}`);
    if (!file.startsWith(root)) return new Response("Not found", { status: 404 });
    if (isAudioFile(file) && fs.existsSync(file)) return serveAudio(file, request.headers.get("range"));
    return net.fetch(pathToFileURL(file).toString());
  });

  const window = new BrowserWindow({
    title: "OH",
    icon: app.isPackaged ? path.join(process.resourcesPath, "build/icon.png") : path.join(__dirname, "../build/icon.png"),
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: "#f7ead7",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      backgroundThrottling: false,
      autoplayPolicy: "no-user-gesture-required",
    },
  });
  mainWindow = window;
  const netease = createNeteaseAccount({
    credentialFile: path.join(userDataRoot, "netease-session.bin"),
    safeStorage,
  });
  for (const [action, handler] of Object.entries(netease)) {
    ipcMain.handle(`netease:${action}`, (event, ...args) => {
      if (event.sender !== window.webContents || event.senderFrame?.url !== "berry://game/") {
        throw new Error("仅限 OH 唱片柜使用");
      }
      return handler(...args);
    });
  }
  let pomodoroMiniWindow = null;
  let pomodoroMiniSnapshot = null;
  let pomodoroMiniDragOrigin = null;
  const openPomodoroMini = () => {
    if (pomodoroMiniWindow && !pomodoroMiniWindow.isDestroyed()) {
      pomodoroMiniWindow.show();
      pomodoroMiniWindow.focus();
      return;
    }
    pomodoroMiniWindow = new BrowserWindow({
      title: "OH · 橙子专注钟",
      icon: app.isPackaged ? path.join(process.resourcesPath, "build/icon.png") : path.join(__dirname, "../build/icon.png"),
      width: 160,
      height: 160,
      minWidth: 160,
      minHeight: 160,
      maxWidth: 160,
      maxHeight: 160,
      frame: false,
      thickFrame: false,
      roundedCorners: false,
      transparent: true,
      backgroundColor: "#00000000",
      alwaysOnTop: true,
      hasShadow: false,
      movable: true,
      resizable: false,
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, "preload.cjs"),
        backgroundThrottling: false,
      },
    });
    pomodoroMiniWindow.setMovable(true);
    pomodoroMiniWindow.setAlwaysOnTop(true, "floating");
    pomodoroMiniWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    pomodoroMiniWindow.webContents.once("did-finish-load", () => {
      if (pomodoroMiniSnapshot && pomodoroMiniWindow && !pomodoroMiniWindow.isDestroyed()) {
        pomodoroMiniWindow.webContents.send("pomodoro-mini:state", pomodoroMiniSnapshot);
      }
    });
    void pomodoroMiniWindow.loadURL("berry://game/pomodoro.html");
    pomodoroMiniWindow.on("closed", () => { pomodoroMiniDragOrigin = null; pomodoroMiniWindow = null; });
  };
  ipcMain.on("pomodoro-mini:open", (event) => {
    if (event.sender === window.webContents) openPomodoroMini();
  });
  // 离开自习室时橙子钟收掉：小窗也一起关
  ipcMain.on("pomodoro-mini:close", (event) => {
    if (event.sender === window.webContents && pomodoroMiniWindow && !pomodoroMiniWindow.isDestroyed()) pomodoroMiniWindow.close();
  });
  // 专注时自动最小化：开始专注就把游戏窗口收到任务栏（音乐照常放），桌面上留着橙子小窗可以随时暂停；
  // 转到休息或暂停时，把窗口恢复成原来的样子（原来是最大化的仍然是最大化）。只恢复我们自己收起来的窗口。
  let focusMinimized = false;
  let focusOpenedMini = false;
  ipcMain.on("focus-window:enter", (event) => {
    if (event.sender !== window.webContents || window.isDestroyed() || window.isMinimized()) return;
    focusOpenedMini = !(pomodoroMiniWindow && !pomodoroMiniWindow.isDestroyed());
    openPomodoroMini();
    window.minimize();
    focusMinimized = true;
  });
  ipcMain.on("focus-window:leave", (event) => {
    if (event.sender !== window.webContents || window.isDestroyed() || !focusMinimized) return;
    focusMinimized = false;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
    if (focusOpenedMini && pomodoroMiniWindow && !pomodoroMiniWindow.isDestroyed()) pomodoroMiniWindow.close();
    focusOpenedMini = false;
  });
  ipcMain.on("pomodoro-mini:sync", (event, snapshot) => {
    if (event.sender !== window.webContents || !snapshot || typeof snapshot.remaining !== "number" || typeof snapshot.progress !== "number") return;
    pomodoroMiniSnapshot = snapshot;
    if (pomodoroMiniWindow && !pomodoroMiniWindow.isDestroyed()) pomodoroMiniWindow.webContents.send("pomodoro-mini:state", snapshot);
  });
  ipcMain.on("pomodoro-mini:action", (event, action) => {
    if (!pomodoroMiniWindow || event.sender !== pomodoroMiniWindow.webContents || (action !== "start" && action !== "pause") || window.isDestroyed()) return;
    window.webContents.send("pomodoro-mini:action", action);
  });
  ipcMain.on("pomodoro-mini:drag-start", (event, point) => {
    if (!pomodoroMiniWindow || pomodoroMiniWindow.isDestroyed() || event.sender !== pomodoroMiniWindow.webContents || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    const bounds = pomodoroMiniWindow.getContentBounds();
    pomodoroMiniDragOrigin = { pointerX: point.x, pointerY: point.y, windowX: bounds.x, windowY: bounds.y, width: bounds.width, height: bounds.height };
  });
  ipcMain.on("pomodoro-mini:drag-move", (event, point) => {
    if (!pomodoroMiniDragOrigin || !pomodoroMiniWindow || pomodoroMiniWindow.isDestroyed() || event.sender !== pomodoroMiniWindow.webContents || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    const x = Math.round(pomodoroMiniDragOrigin.windowX + point.x - pomodoroMiniDragOrigin.pointerX);
    const y = Math.round(pomodoroMiniDragOrigin.windowY + point.y - pomodoroMiniDragOrigin.pointerY);
    const current = pomodoroMiniWindow.getContentBounds();
    if (x !== current.x || y !== current.y) pomodoroMiniWindow.setContentBounds({ x, y, width: pomodoroMiniDragOrigin.width, height: pomodoroMiniDragOrigin.height }, false);
  });
  ipcMain.on("pomodoro-mini:drag-end", (event) => {
    if (pomodoroMiniWindow && !pomodoroMiniWindow.isDestroyed() && event.sender === pomodoroMiniWindow.webContents) pomodoroMiniDragOrigin = null;
  });
  const sendUpdate = (status) => window.webContents.send("update:status", status);
  let pomodoroTimer = null;
  const cancelPomodoroTimer = () => {
    if (pomodoroTimer) clearTimeout(pomodoroTimer);
    pomodoroTimer = null;
  };
  const dataFile = path.join(userDataRoot, "user-data.json");
  const storage = createStorage(dataFile, { journalPhotosDirectory });
  ipcMain.on("storage:load", (event, key) => { event.returnValue = storage.load(key); });
  ipcMain.on("storage:save", (_event, key, value) => storage.save(key, value));
  ipcMain.on("storage:remove", (_event, key) => { if (typeof key === "string" && key.startsWith("berry-")) storage.remove(key); });
  ipcMain.on("storage:initialize", (event, legacyData) => {
    event.returnValue = event.sender === window.webContents ? storage.initialize(legacyData) : storage.snapshot();
  });
  ipcMain.on("storage:snapshot", (event) => { event.returnValue = storage.snapshot(); });
  ipcMain.handle("storage:export", async (event) => {
    if (event.sender !== window.webContents) return { status: "error", message: "无法读取当前游戏数据" };
    try {
      const date = new Date().toISOString().slice(0, 10);
      const result = await dialog.showSaveDialog(window, {
        title: "导出 OH 完整备份",
        defaultPath: `OH-backup-${date}.ohbackup`,
        filters: [{ name: "OH 备份", extensions: ["ohbackup"] }],
      });
      if (result.canceled || !result.filePath) return { status: "cancelled" };
      const payload = storage.exportPayload({ sourcePlatform: process.platform, appVersion: app.getVersion() });
      fs.writeFileSync(result.filePath, JSON.stringify(payload, null, 2), "utf8");
      return { status: "exported" };
    } catch (error) {
      return { status: "error", message: error instanceof Error ? error.message : "备份导出失败" };
    }
  });
  ipcMain.handle("storage:import", async (event) => {
    if (event.sender !== window.webContents) return { status: "error", message: "无法写入当前游戏数据" };
    try {
      const result = await dialog.showOpenDialog(window, {
        title: "导入 OH 完整备份",
        properties: ["openFile"],
        filters: [{ name: "OH 备份", extensions: ["ohbackup", "json"] }],
      });
      if (result.canceled || !result.filePaths[0]) return { status: "cancelled" };
      const keys = storage.importPayload(JSON.parse(fs.readFileSync(result.filePaths[0], "utf8")));
      return { status: "imported", importedKeys: keys.length };
    } catch (error) {
      return { status: "error", message: error instanceof Error ? error.message : "备份导入失败" };
    }
  });
  ipcMain.handle("journal-photo:select", async (event) => {
    if (event.sender !== window.webContents) return { status: "error", message: "无法读取当前照片" };
    try {
      const result = await dialog.showOpenDialog(window, {
        title: "选择日记照片",
        properties: ["openFile"],
        filters: [{ name: "照片", extensions: ["jpg", "jpeg", "png", "webp"] }],
      });
      if (result.canceled || !result.filePaths[0]) return { status: "cancelled" };
      const source = nativeImage.createFromPath(result.filePaths[0]);
      if (source.isEmpty()) return { status: "error", message: "这张照片无法读取，请换一张试试" };
      const size = source.getSize();
      const longestSide = Math.max(size.width, size.height);
      const image = longestSide > 1600
        ? source.resize(size.width >= size.height ? { width: 1600, quality: "best" } : { height: 1600, quality: "best" })
        : source;
      const resizedSize = image.getSize();
      const fileName = `journal-${randomUUID()}.jpg`;
      fs.mkdirSync(journalPhotosDirectory, { recursive: true });
      fs.writeFileSync(path.join(journalPhotosDirectory, fileName), image.toJPEG(85));
      return { status: "selected", photo: { fileName, width: resizedSize.width, height: resizedSize.height } };
    } catch (error) {
      return { status: "error", message: error instanceof Error ? error.message : "照片导入失败" };
    }
  });
  ipcMain.handle("journal-photo:remove", (event, fileName) => {
    if (event.sender !== window.webContents || !/^journal-[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$/i.test(fileName)) return false;
    fs.rmSync(path.join(journalPhotosDirectory, fileName), { force: true });
    return true;
  });
  ipcMain.on("pomodoro:schedule", (event, endsAt, phase) => {
    if (event.sender !== window.webContents || !Number.isFinite(endsAt) || (phase !== "focus" && phase !== "break")) return;
    cancelPomodoroTimer();
    const delay = Math.max(0, Math.min(endsAt - Date.now(), 2_147_483_647));
    pomodoroTimer = setTimeout(() => {
      pomodoroTimer = null;
      const focusFinished = phase === "focus";
      const notification = new Notification({
        title: focusFinished ? "专注完成 · 草莓到账" : "休息结束",
        body: focusFinished ? "完成 1 个橙子专注循环，获得 5 颗草莓。现在休息 5 分钟吧！" : "新的 25 分钟专注已经准备好。",
        icon: app.isPackaged ? path.join(process.resourcesPath, "build/icon.png") : path.join(__dirname, "../build/icon.png"),
        silent: false,
      });
      notification.on("click", () => {
        if (window.isDestroyed()) return;
        if (window.isMinimized()) window.restore();
        window.show();
        window.focus();
      });
      notification.show();
      if (!window.isDestroyed()) window.webContents.send("pomodoro:finished", phase);
    }, delay);
  });
  ipcMain.on("pomodoro:cancel", (event) => { if (event.sender === window.webContents) cancelPomodoroTimer(); });
  setupStudy({ window, configFile: path.join(app.getPath("userData"), "study.json"), theaterConfigFile: path.join(app.getPath("userData"), "theater.json") });
  ipcMain.on("theater:open", (event) => {
    if (event.sender !== window.webContents) return;
    const icon = app.isPackaged ? path.join(process.resourcesPath, "build/icon.png") : path.join(__dirname, "../build/icon.png");
    if (theaterTestMode) openTheaterTestPair({ icon, parent: window, workArea: screen.getDisplayMatching(window.getBounds()).workArea, notebookDir: app.getPath("userData") });
    else openTheaterWindow({ icon, parent: window, configFile: path.join(app.getPath("userData"), "theater.json") });
  });
  autoUpdater.autoDownload = false;
  autoUpdater.on("update-available", (info) => sendUpdate({
    phase: "available",
    name: info.releaseName || `草莓打卡屋 v${info.version}`,
    notes: Array.isArray(info.releaseNotes) ? info.releaseNotes.map((item) => item.note).join("\n") : info.releaseNotes,
  }));
  autoUpdater.on("download-progress", (progress) => sendUpdate({ phase: "downloading", percent: progress.percent }));
  autoUpdater.on("update-downloaded", (info) => sendUpdate({ phase: "downloaded", name: `v${info.version} 已下载`, message: "点击按钮安装，新版本会自动重新打开。" }));
  autoUpdater.on("error", () => sendUpdate({ phase: "error", message: "暂时无法获取更新，请稍后再试。" }));
  ipcMain.handle("update:download", () => autoUpdater.downloadUpdate());
  ipcMain.handle("app:version", () => app.getVersion());
  ipcMain.on("update:install", () => autoUpdater.quitAndInstall());
  window.webContents.setUserAgent(`${window.webContents.getUserAgent()} BerryWorkoutDesktop`);
  ipcMain.handle("lock:open", async (event, code) => {
    if (event.sender !== window.webContents) return false;
    const wasOpen = lock.open;
    const right = await lock.tryCode(code);
    // 等密码页开门的动画走完，再换成小屋；进了小屋才查更新，提示才有地方显示
    if (right && !wasOpen) setTimeout(() => {
      if (window.isDestroyed()) return;
      window.webContents.once("did-finish-load", () => { if (app.isPackaged) autoUpdater.checkForUpdates().catch(() => {}); });
      window.loadURL("berry://game/");
    }, LOCK_OPENING_MS);
    return right;
  });
  window.loadURL("berry://game/lock.html");
  window.on("closed", () => {
    mainWindow = null;
    cancelPomodoroTimer();
    if (pomodoroMiniWindow && !pomodoroMiniWindow.isDestroyed()) pomodoroMiniWindow.close();
  });
  let plannerTimers = [];
  const clearPlannerTimers = () => { plannerTimers.forEach((timer) => clearTimeout(timer)); plannerTimers = []; };
  ipcMain.on("planner:reminders", (event, reminders) => {
    if (event.sender !== window.webContents || !Array.isArray(reminders)) return;
    clearPlannerTimers();
    for (const reminder of reminders.slice(0, 40)) {
      if (!reminder || !Number.isFinite(reminder.at) || typeof reminder.title !== "string") continue;
      const delay = reminder.at - Date.now();
      if (delay <= 0 || delay > 2_147_483_647) continue;
      plannerTimers.push(setTimeout(() => {
        const notification = new Notification({
          title: reminder.title.slice(0, 80),
          body: typeof reminder.body === "string" ? reminder.body.slice(0, 120) : "",
          icon: app.isPackaged ? path.join(process.resourcesPath, "build/icon.png") : path.join(__dirname, "../build/icon.png"),
          silent: false,
        });
        notification.on("click", () => {
          if (window.isDestroyed()) return;
          if (window.isMinimized()) window.restore();
          window.show();
          window.focus();
        });
        notification.show();
      }, delay));
    }
  });
  window.on("closed", clearPlannerTimers);
  // The player's DeepSeek API key lives outside user-data.json so backups and save migration never copy it.
  const aiKeyFile = path.join(userDataRoot, "ai-key.bin");
  const readAiKey = () => {
    try {
      const stored = fs.readFileSync(aiKeyFile);
      return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(stored) : stored.toString("utf8");
    } catch { return null; }
  };
  ipcMain.handle("ai-key:has", (event) => event.sender === window.webContents && Boolean(readAiKey()));
  ipcMain.handle("ai-key:get", (event) => event.sender === window.webContents ? readAiKey() : null);
  ipcMain.handle("ai-key:set", (event, key) => {
    if (event.sender !== window.webContents || typeof key !== "string" || !key.trim() || key.length > 400) return;
    const value = key.trim();
    fs.writeFileSync(aiKeyFile, safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(value) : Buffer.from(value, "utf8"));
  });
  ipcMain.handle("ai-key:clear", (event) => { if (event.sender === window.webContents) fs.rmSync(aiKeyFile, { force: true }); });
});

app.on("window-all-closed", () => app.quit());
