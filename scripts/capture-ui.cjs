const fs = require("fs/promises");
const path = require("path");
const { app, BrowserWindow, ipcMain } = require("electron");

const root = path.join(__dirname, "..");
const outputDir = path.join(root, ".ui-check");
const entry = path.join(root, "dist", "index.html");

async function render(window, name, query, delay = 700) {
  await window.loadFile(entry, { query });
  await new Promise((resolve) => setTimeout(resolve, delay));
  const image = await window.webContents.capturePage();
  await fs.writeFile(path.join(outputDir, `${name}.png`), image.toPNG());
}

app.whenReady().then(async () => {
  ipcMain.handle("get-runtimes", () => ({
    python: { available: false },
    cpp: { available: false },
    java: { available: false }
  }));
  await fs.mkdir(outputDir, { recursive: true });
  const window = new BrowserWindow({
    width: 1480,
    height: 940,
    show: false,
    backgroundColor: "#f4f7fb",
    webPreferences: {
      preload: path.join(root, "electron", "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  try {
    await render(window, "dashboard-wide", { page: "dashboard" });
    await window.webContents.executeJavaScript(`localStorage.setItem("codeflow-state-v2", ${JSON.stringify(JSON.stringify({
      name: "回归测试",
      goal: 5,
      theme: "dark",
      favorites: ["catalog:maximum-number-of-vowels-in-a-substring-of-given-length"],
      recent: ["catalog:maximum-number-of-vowels-in-a-substring-of-given-length"],
      statuses: { "catalog:maximum-number-of-vowels-in-a-substring-of-given-length": "attempted" }
    }))})`);
    window.setSize(720, 900);
    await render(window, "favorites-mobile", { page: "favorites" });
    window.setSize(1480, 940);
    await render(window, "workspace-wide", { page: "workspace", problem: "lc-1" }, 3500);
    process.stdout.write(`${outputDir}\n`);
  } finally {
    window.destroy();
    app.quit();
  }
}).catch((error) => {
  process.stderr.write(`${error?.stack || error}\n`);
  app.exit(1);
});
