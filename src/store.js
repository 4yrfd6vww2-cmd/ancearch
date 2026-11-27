const Store = require("electron-store");

const store = new Store({
  name: "ansearch-settings",
  defaults: {
    theme: "dark",
    adblockEnabled: true,
    maxActiveTabs: 6,
    gpuEnabled: true,
    forceDarkWebsites: false,
    homepage: "https://duckduckgo.com/",
    bookmarks: [],
    history: [],
    extensions: [], // list of absolute folder paths loaded as unpacked extensions
    proxy: { server: "", type: "socks5" },
    vlessUri: "",
    vpnEnabled: false,
    aiProvider: "gemini",
    aiApiKey: "",
    aiHistory: []
  }
});

module.exports = store;
