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
    accentColor: "",
    customCss: "",
    visualStyle: "minimal", // "minimal" | "liquidGlass" | "nothingUi"
    uiLanguage: "ru", // "ru" | "en"
    fakeIp: "", // cosmetic only, see VPN tab — never used for real networking
    homeBackground: "",
    homeBlur: 24,
    homeShowClock: true,
    homeShortcuts: [
      { title: "YouTube", url: "https://youtube.com" },
      { title: "Wikipedia", url: "https://ru.wikipedia.org" },
      { title: "GitHub", url: "https://github.com" },
      { title: "Translate", url: "https://translate.google.com" }
    ],
    bookmarks: [],
    history: [],
    extensions: [], // list of absolute folder paths loaded as unpacked extensions
    proxy: { server: "", type: "socks5" },
    vlessUri: "",
    vpnEnabled: false,
    aiProvider: "groq",
    aiApiKey: "",
    aiHistory: []
  }
});

// Older builds defaulted the homepage to Google before DuckDuckGo became
// the default search engine. If the user never explicitly changed it away
// from that old stale default, bring existing installs up to date once.
if (store.get("homepage") === "https://google.com") {
  store.set("homepage", "https://duckduckgo.com/");
}

module.exports = store;
