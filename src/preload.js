const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("ansearch", {
  // window controls
  minimize: () => ipcRenderer.send("window:minimize"),
  maximize: () => ipcRenderer.send("window:maximize"),
  close: () => ipcRenderer.send("window:close"),

  // tabs
  createTab: (url, isPrivate) => ipcRenderer.send("tabs:create", { url, isPrivate }),
  closeTab: (id) => ipcRenderer.send("tabs:close", { id }),
  activateTab: (id) => ipcRenderer.send("tabs:activate", { id }),
  onTabsUpdated: (cb) => ipcRenderer.on("tabs:updated", (e, data) => cb(data)),

  // nav
  go: (input) => ipcRenderer.send("nav:go", { input }),
  back: () => ipcRenderer.send("nav:back"),
  forward: () => ipcRenderer.send("nav:forward"),
  reload: () => ipcRenderer.send("nav:reload"),

  // settings
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setSetting: (key, value) => ipcRenderer.send("settings:set", { key, value }),
  onSettingsUpdated: (cb) => ipcRenderer.on("settings:updated", () => cb()),

  // bookmarks
  listBookmarks: () => ipcRenderer.invoke("bookmarks:list"),
  addBookmark: (url, title) => ipcRenderer.send("bookmarks:add", { url, title }),
  removeBookmark: (url) => ipcRenderer.send("bookmarks:remove", { url }),

  // history
  listHistory: () => ipcRenderer.invoke("history:list"),
  clearHistory: () => ipcRenderer.send("history:clear"),

  // extensions
  listExtensions: () => ipcRenderer.invoke("extensions:list"),
  addExtension: () => ipcRenderer.invoke("extensions:add"),
  removeExtension: (id) => ipcRenderer.send("extensions:remove", { id }),

  openExternal: (url) => ipcRenderer.send("shell:openExternal", url),

  // child windows
  openSettings: () => ipcRenderer.send("window:openSettings"),
  openAi: () => ipcRenderer.send("window:openAi"),

  // vpn
  getVpnStatus: () => ipcRenderer.invoke("vpn:getStatus"),
  toggleVpn: () => ipcRenderer.invoke("vpn:toggle"),

  // ai
  captureTabScreenshot: () => ipcRenderer.invoke("screenshot:captureActiveTab"),
  aiSend: (message, screenshotDataUrl) => ipcRenderer.invoke("ai:send", { message, screenshotDataUrl })
});
