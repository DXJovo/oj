const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  openExternal: (url) => ipcRenderer.invoke("open-external", url),
  copyText: (text) => ipcRenderer.invoke("copy-text", text),
  getRuntimes: () => ipcRenderer.invoke("get-runtimes"),
  getLeetCodeProblem: (slug) => ipcRenderer.invoke("get-leetcode-problem", slug),
  executeCode: (request) => ipcRenderer.invoke("execute-code", request),
  platform: process.platform
});
