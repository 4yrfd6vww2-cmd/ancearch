const { contextBridge, ipcRenderer } = require("electron");

// This same preload is attached to the main chrome window AND every tab's
// BrowserView (so Settings/AI/Home can be regular tabs instead of separate
// OS windows). Full access is only for our own 4 trusted local pages —
// anywhere else (a real website the user navigated to in a tab) gets
// nothing, since exposeInMainWorld is simply never called there.
const TRUSTED_PAGES = ["/ui/index.html", "/ui/home.html", "/ui/settings.html", "/ui/ai.html"];
const isTrustedPage =
  location.protocol === "file:" && TRUSTED_PAGES.some((p) => location.pathname.endsWith(p));

if (isTrustedPage) {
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

    // settings / AI now open as regular tabs, not separate windows
    openSettings: () => ipcRenderer.send("window:openSettings"),
    openAi: () => ipcRenderer.send("window:openAi"),

    // vpn
    getVpnStatus: () => ipcRenderer.invoke("vpn:getStatus"),
    toggleVpn: () => ipcRenderer.invoke("vpn:toggle"),
    useFreeVpnServer: () => ipcRenderer.invoke("vpn:useFreeServer"),

    // privacy / Tor
    getPrivacyStatus: () => ipcRenderer.invoke("privacy:getStatus"),
    toggleTor: () => ipcRenderer.invoke("privacy:toggleTor"),

    // downloads — speed / percent / time-left panel in the toolbar
    listDownloads: () => ipcRenderer.invoke("downloads:list"),
    onDownloadsUpdated: (cb) => ipcRenderer.on("downloads:updated", (e, list) => cb(list)),
    openDownloadFile: (id) => ipcRenderer.send("downloads:openFile", id),
    openDownloadFolder: (id) => ipcRenderer.send("downloads:openFolder", id),
    clearDownloads: () => ipcRenderer.send("downloads:clear"),

    // home dashboard background photo
    chooseBackground: () => ipcRenderer.invoke("home:chooseBackground"),
    clearBackground: () => ipcRenderer.send("settings:set", { key: "homeBackground", value: "" }),

    // ai
    captureTabScreenshot: () => ipcRenderer.invoke("screenshot:captureActiveTab"),
    aiSend: (message, screenshotDataUrl) => ipcRenderer.invoke("ai:send", { message, screenshotDataUrl })
  });
}
