const { app, BrowserWindow, clipboard, ipcMain, shell } = require("electron");
const path = require("path");
const { detectRuntimes, executeNativeCode } = require("./compiler.cjs");
const { fetchLeetCodeProblem } = require("./leetcode.cjs");

function safeExternalUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: "#f4f7fb",
    titleBarStyle: "hiddenInset",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  const devUrl = process.env.ELECTRON_START_URL;
  if (devUrl) {
    window.loadURL(devUrl);
  } else {
    window.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  window.webContents.setWindowOpenHandler(({ url }) => {
    const external = safeExternalUrl(url);
    if (external) shell.openExternal(external);
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, url) => {
    const internal = devUrl ? url.startsWith(devUrl) : url.startsWith("file:");
    if (internal) return;
    event.preventDefault();
    const external = safeExternalUrl(url);
    if (external) shell.openExternal(external);
  });

  window.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
}

ipcMain.handle("open-external", async (_event, url) => {
  const external = safeExternalUrl(url);
  if (external) {
    await shell.openExternal(external);
    return true;
  }
  return false;
});

ipcMain.handle("get-runtimes", async () => detectRuntimes());

ipcMain.handle("copy-text", async (_event, text) => {
  if (typeof text !== "string" || text.length > 100000) return false;
  clipboard.writeText(text);
  return true;
});

ipcMain.handle("execute-code", async (_event, request) => {
  return executeNativeCode(request);
});

ipcMain.handle("get-leetcode-problem", async (_event, slug) => {
  return fetchLeetCodeProblem(slug, path.join(app.getPath("userData"), "leetcode-problem-cache"));
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
