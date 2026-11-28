const { contextBridge, ipcRenderer } = require("electron");

// This preload is attached to every tab's BrowserView so our own home.html
// dashboard can talk to the main process, but it must never hand that
// power to an arbitrary website the user later navigates to in the same
// tab. Electron re-runs the preload on every navigation, so gating the
// contextBridge call on the page's own URL is enough: anywhere else,
// window.ansearchHome simply never appears.
if (location.protocol === "file:" && location.pathname.endsWith("/ui/home.html")) {
  contextBridge.exposeInMainWorld("ansearchHome", {
    getSettings: () => ipcRenderer.invoke("settings:get"),
    setSetting: (key, value) => ipcRenderer.send("settings:set", { key, value }),
    onSettingsUpdated: (cb) => ipcRenderer.on("settings:updated", () => cb()),

    chooseBackground: () => ipcRenderer.invoke("home:chooseBackground"),
    clearBackground: () => ipcRenderer.send("settings:set", { key: "homeBackground", value: "" }),

    search: (query) => ipcRenderer.send("nav:go", { input: query }),
    navigate: (url) => ipcRenderer.send("nav:go", { input: url }),
    openAi: () => ipcRenderer.send("window:openAi")
  });
}
