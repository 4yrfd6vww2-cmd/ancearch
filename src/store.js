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
    torEnabled: false,
    aiProvider: "groq",
    aiApiKey: "",
    aiHistory: [],
    // Privacy & anonymity tab — each one togglable, since a hard-locked
    // default could break sites some people actually need (video calls over
    // WebRTC, sites that check the referrer, odd UA-sniffing sites).
    webrtcLeakProtection: true,
    strictReferrerPolicy: true,
    spoofUserAgent: false,
    clearDataOnExit: false,
    // "Remember login info" — off by default since it stores credentials,
    // even encrypted. savedLogins: [{ origin, username, passwordEnc (base64), updatedAt }]
    rememberLogins: false,
    savedLogins: []
  }
});

// Older builds defaulted the homepage to Google before DuckDuckGo became
// the default search engine. If the user never explicitly changed it away
// from that old stale default, bring existing installs up to date once.
if (store.get("homepage") === "https://google.com") {
  store.set("homepage", "https://duckduckgo.com/");
}

module.exports = store;
