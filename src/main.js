const { app, BrowserWindow, BrowserView, ipcMain, session, dialog, shell, safeStorage } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");
const https = require("https");
const { SocksProxyAgent } = require("socks-proxy-agent");
const store = require("./store");
const adblockDomains = require("./adblock");

// GPU setting must be applied before app is ready.
if (store.get("gpuEnabled") === false) {
  app.disableHardwareAcceleration();
}

// --- Performance flags (must be set before app is ready) ---
// Lets several tabs/origins share one renderer process instead of always
// spawning a new one — the single biggest memory lever on weak hardware.
app.commandLine.appendSwitch("renderer-process-limit", "4");
// Turns off Chromium subsystems this browser has no use for: predictive
// preconnects to links on the page, the built-in Translate ML feature, and
// casting-to-TV support — each one is background CPU/RAM for nothing here.
app.commandLine.appendSwitch("disable-features", "NetworkPrediction,Translate,MediaRouter,OptimizationHints");
// Caps the on-disk HTTP cache so it can't grow without bound — important
// on old machines that often still have a spinning HDD, not an SSD.
app.commandLine.appendSwitch("disk-cache-size", String(50 * 1024 * 1024));
// No telemetry/update pings of our own — updates ship via GitHub Releases —
// so Chromium's background networking has nothing useful to do here.
app.commandLine.appendSwitch("disable-background-networking");

// Forces actual website content dark, not just the browser's own UI.
// Must be set before app is ready, so toggling it needs a restart.
if (store.get("forceDarkWebsites")) {
  app.commandLine.appendSwitch("force-dark-mode");
  app.commandLine.appendSwitch("enable-features", "WebContentsForceDark");
}

const CHROME_HEIGHT = 84; // px reserved at top for tab bar + address bar

// Local, fully-customizable new-tab/home dashboard — replaces loading the
// configured search engine directly as the first thing every tab shows.
const HOME_URL = pathToFileURL(path.join(__dirname, "ui", "home.html")).toString();
// Settings and the AI assistant are regular tabs too now, not separate OS
// windows — opening either just switches to (or creates) a tab for it.
const SETTINGS_URL = pathToFileURL(path.join(__dirname, "ui", "settings.html")).toString();
const AI_URL = pathToFileURL(path.join(__dirname, "ui", "ai.html")).toString();

let mainWindow = null;
let tabs = []; // { id, view, title, url, isPrivate, lastActive }
let activeTabId = null;
let nextTabId = 1;
const adblockAttachedSessions = new Set();

function attachAdblock(ses) {
  if (adblockAttachedSessions.has(ses)) return;
  adblockAttachedSessions.add(ses);
  ses.webRequest.onBeforeRequest((details, callback) => {
    if (!store.get("adblockEnabled")) return callback({ cancel: false });
    const url = details.url;
    const blocked = adblockDomains.some((d) => url.includes(d));
    callback({ cancel: blocked });
  });
}

// ---- Privacy hardening (toggles in "Приватность и анонимность") ----
const privacyHardenedSessions = new Set();
let baseUserAgent = null; // the real default UA, captured once before any override

function spoofedUserAgentString() {
  // A generic, very common desktop Chrome UA — doesn't reveal this is an
  // Electron app or its specific Chromium build, just blends in.
  return "Mozilla/5.0 (Windows NT 6.1; Win32) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
}

function applyPrivacyHardening(ses) {
  if (baseUserAgent === null) baseUserAgent = ses.getUserAgent();
  ses.setUserAgent(store.get("spoofUserAgent") ? spoofedUserAgentString() : baseUserAgent);

  if (privacyHardenedSessions.has(ses)) return;
  privacyHardenedSessions.add(ses);
  ses.webRequest.onBeforeSendHeaders((details, callback) => {
    if (store.get("strictReferrerPolicy") && details.requestHeaders["Referer"]) {
      try {
        const refererOrigin = new URL(details.requestHeaders["Referer"]).origin;
        const targetOrigin = new URL(details.url).origin;
        if (refererOrigin !== targetOrigin) {
          // Cross-site request: only the origin is sent, not the exact page
          // path/query — same idea as browsers' "strict-origin" policy.
          details.requestHeaders["Referer"] = refererOrigin + "/";
        }
      } catch (e) {
        /* malformed URL — leave the header alone */
      }
    }
    callback({ requestHeaders: details.requestHeaders });
  });
}

// WebRTC can leak the real local/public IP via STUN requests even while all
// regular traffic is going through Tor or a VPN, unless it's told to never
// use non-proxied UDP. This is set per-webContents (it lives on WebContents,
// not Session, in Electron's API), so it must be applied to each tab's view
// once it exists, not to the session alone.
function applyWebRTCPolicy(webContents) {
  if (!webContents || webContents.isDestroyed()) return;
  webContents.setWebRTCIPHandlingPolicy(
    store.get("webrtcLeakProtection") ? "disable_non_proxied_udp" : "default"
  );
}

function reapplyPrivacyHardeningEverywhere() {
  const seen = new Set();
  tabs.forEach((t) => {
    if (t.view) {
      const ses = t.view.webContents.session;
      if (!seen.has(ses)) {
        seen.add(ses);
        applyPrivacyHardening(ses);
      }
      applyWebRTCPolicy(t.view.webContents);
    }
  });
  applyPrivacyHardening(session.fromPartition("persist:ansearch"));
}

// ---- Saved logins ("remember login info", multiple accounts per site) ----
// Passwords are encrypted at rest with Electron's safeStorage, which uses
// Windows' own DPAPI — so the encrypted blob is only readable on this same
// Windows user account, same as how Chrome/Edge themselves store passwords.
function encryptPassword(plain) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error("Шифрование паролей недоступно в этой системе.");
  }
  return safeStorage.encryptString(plain).toString("base64");
}
function decryptPassword(enc) {
  try {
    return safeStorage.decryptString(Buffer.from(enc, "base64"));
  } catch (e) {
    return null;
  }
}

function saveLoginCredential(origin, username, password) {
  if (!origin || !username || !password) return;
  const list = store.get("savedLogins") || [];
  const passwordEnc = encryptPassword(password);
  const idx = list.findIndex((l) => l.origin === origin && l.username === username);
  const record = { origin, username, passwordEnc, updatedAt: Date.now() };
  if (idx >= 0) list[idx] = record;
  else list.push(record);
  store.set("savedLogins", list);
}

function getLoginsForOrigin(origin) {
  return (store.get("savedLogins") || [])
    .filter((l) => l.origin === origin)
    .map((l) => ({ username: l.username, password: decryptPassword(l.passwordEnc) }))
    .filter((l) => l.password !== null);
}

// ---- Download manager: speed / percent / time-left for the toolbar panel ----
const downloads = []; // newest first: { id, filename, url, savePath, totalBytes, receivedBytes, state, speedBps }
let nextDownloadId = 1;
const downloadsWiredSessions = new Set();

function sendDownloadsUpdate() {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("downloads:updated", downloads);
}

function wireDownloadsForSession(ses) {
  if (downloadsWiredSessions.has(ses)) return;
  downloadsWiredSessions.add(ses);
  ses.on("will-download", (event, item) => {
    const record = {
      id: nextDownloadId++,
      filename: item.getFilename(),
      url: item.getURL(),
      savePath: "",
      totalBytes: item.getTotalBytes(),
      receivedBytes: 0,
      state: "progressing",
      speedBps: 0
    };
    downloads.unshift(record);
    if (downloads.length > 30) downloads.length = 30;
    sendDownloadsUpdate();

    let lastBytes = 0;
    let lastTime = Date.now();
    item.on("updated", (e2, state) => {
      record.state = state; // "progressing" | "interrupted"
      record.receivedBytes = item.getReceivedBytes();
      record.totalBytes = item.getTotalBytes();
      const now = Date.now();
      const dt = (now - lastTime) / 1000;
      if (dt >= 0.4) {
        record.speedBps = Math.max(0, (record.receivedBytes - lastBytes) / dt);
        lastBytes = record.receivedBytes;
        lastTime = now;
        sendDownloadsUpdate();
      }
    });
    item.once("done", (e2, state) => {
      record.state = state; // "completed" | "cancelled" | "interrupted"
      record.receivedBytes = item.getReceivedBytes();
      record.savePath = item.getSavePath();
      record.speedBps = 0;
      sendDownloadsUpdate();
    });
  });
}

function sendTabsUpdate() {
  if (!mainWindow) return;
  const payload = tabs.map((t) => ({
    id: t.id,
    title: t.title || t.url,
    url: t.url,
    isPrivate: t.isPrivate,
    loading: t.loading || false
  }));
  mainWindow.webContents.send("tabs:updated", { tabs: payload, activeTabId });
}

function enforceTabLimit() {
  const limit = store.get("maxActiveTabs") || 6;
  const loaded = tabs.filter((t) => t.view && !t.suspended && t.id !== activeTabId);
  if (loaded.length <= limit - 1) return;
  // Suspend least-recently-active loaded tabs beyond the limit.
  const sorted = loaded.sort((a, b) => a.lastActive - b.lastActive);
  const excess = sorted.length - (limit - 1);
  for (let i = 0; i < excess; i++) {
    suspendTab(sorted[i]);
  }
}

function suspendTab(tab) {
  if (tab.suspended || tab.id === activeTabId) return;
  try {
    mainWindow.removeBrowserView(tab.view);
    tab.lastUrl = tab.view.webContents.getURL() || tab.url;
    tab.view.webContents.destroy();
  } catch (e) {
    // ignore
  }
  tab.view = null;
  tab.suspended = true;
  sendTabsUpdate();
}

function resumeTab(tab) {
  if (!tab.suspended) return;
  createViewForTab(tab);
  tab.view.webContents.loadURL(tab.lastUrl || tab.url);
  tab.suspended = false;
}

function createViewForTab(tab) {
  const partition = tab.isPrivate ? `inmemory-${tab.id}` : "persist:ansearch";
  const ses = session.fromPartition(partition, { cache: !tab.isPrivate });
  attachAdblock(ses);
  wireDownloadsForSession(ses);
  applyPrivacyHardening(ses);
  const view = new BrowserView({
    webPreferences: {
      session: ses,
      contextIsolation: true,
      nodeIntegration: false,
      // Same preload as the main chrome window. It only exposes the
      // window.ansearch API for our own trusted local pages (home/
      // settings/ai), gated by URL inside the script itself — ordinary
      // web content loaded in this same tab later gets nothing.
      preload: path.join(__dirname, "preload.js"),
      spellcheck: false
    }
  });
  tab.view = view;
  applyWebRTCPolicy(view.webContents);

  view.webContents.on("page-title-updated", (e, title) => {
    tab.title = title;
    sendTabsUpdate();
  });
  view.webContents.on("did-navigate", (e, url) => {
    tab.url = url;
    recordHistory(tab, url);
    sendTabsUpdate();
  });
  view.webContents.on("did-navigate-in-page", (e, url) => {
    tab.url = url;
    sendTabsUpdate();
  });
  view.webContents.on("did-start-loading", () => {
    tab.loading = true;
    sendTabsUpdate();
  });
  view.webContents.on("did-stop-loading", () => {
    tab.loading = false;
    sendTabsUpdate();
  });
  view.webContents.setWindowOpenHandler(({ url }) => {
    createTab(url, tab.isPrivate);
    return { action: "deny" };
  });
}

function recordHistory(tab, url) {
  if (tab.isPrivate) return;
  if (!url || url.startsWith("about:") || url.startsWith("file://")) return;
  const history = store.get("history");
  history.unshift({ url, title: tab.title || url, ts: Date.now() });
  store.set("history", history.slice(0, 5000));
}

function layoutActiveView() {
  if (!mainWindow) return;
  const active = tabs.find((t) => t.id === activeTabId);
  if (!active || !active.view) return;
  const [w, h] = mainWindow.getContentSize();
  active.view.setBounds({ x: 0, y: CHROME_HEIGHT, width: w, height: h - CHROME_HEIGHT });
  active.view.setAutoResize({ width: true, height: true });
}

function switchTab(id) {
  const tab = tabs.find((t) => t.id === id);
  if (!tab) return;
  if (tab.suspended) resumeTab(tab);

  tabs.forEach((t) => {
    if (t.view) mainWindow.removeBrowserView(t.view);
  });
  activeTabId = id;
  tab.lastActive = Date.now();
  mainWindow.addBrowserView(tab.view);
  layoutActiveView();
  sendTabsUpdate();
  enforceTabLimit();
}

function createTab(url, isPrivate = false) {
  const id = nextTabId++;
  const tab = {
    id,
    url: url || HOME_URL,
    title: "Новая вкладка",
    isPrivate,
    lastActive: Date.now(),
    suspended: false
  };
  tabs.push(tab);
  createViewForTab(tab);
  tab.view.webContents.loadURL(tab.url);
  switchTab(id);
  return id;
}

// Settings/AI used to be their own BrowserWindow; now they're just a tab,
// so opening them again should switch to the existing one instead of
// piling up duplicates.
function openOrFocusInternalTab(url) {
  const existing = tabs.find((t) => t.url === url);
  if (existing) {
    switchTab(existing.id);
    return;
  }
  createTab(url);
}

function closeTab(id) {
  const idx = tabs.findIndex((t) => t.id === id);
  if (idx === -1) return;
  const tab = tabs[idx];
  if (tab.view) {
    mainWindow.removeBrowserView(tab.view);
    tab.view.webContents.destroy();
  }
  tabs.splice(idx, 1);
  if (activeTabId === id) {
    const fallback = tabs[idx] || tabs[idx - 1];
    if (fallback) switchTab(fallback.id);
    else createTab();
  }
  sendTabsUpdate();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    frame: false,
    backgroundColor: "#1e1f22",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "ui", "index.html"));
  mainWindow.on("resize", layoutActiveView);

  mainWindow.webContents.on("did-finish-load", () => {
    createTab(HOME_URL);
  });
}

// Settings and the AI assistant used to be their own BrowserWindow; they're
// regular tabs now (see openOrFocusInternalTab), opened via the same
// "window:openSettings"/"window:openAi" IPC messages the toolbar already
// sends, so nothing elsewhere needed to change.

// ---- VLESS/Xray-core VPN support ----
const { spawn } = require("child_process");
const fs = require("fs");
const { buildXrayConfig } = require("./vless");

const XRAY_SOCKS_PORT = 11080;
// Same Windows-7-compatible build the old bundled copy used — see the note
// on the CI download step this replaces for why it has to be this one and
// not the plain Xray-windows-32 build.
const XRAY_DOWNLOAD_URL = "https://github.com/XTLS/Xray-core/releases/latest/download/Xray-win7-32.zip";
let xrayProcess = null;

// Node's child_process.spawn on Windows is known to fail with the opaque
// "spawn UNKNOWN" error when the executable's path contains non-ASCII
// characters (e.g. a Cyrillic Windows username under C:\Users\<имя>\...).
// To sidestep that, stage the binary + its config under a fixed,
// always-ASCII system folder (ProgramData) and spawn it from there instead.
function getXraySafeDir() {
  const base = process.env.ProgramData || process.env.TEMP || process.env.TMP || "C:\\";
  return path.join(base, "ANsearchXray");
}

// Xray-core used to ship inside the installer (resources/xray), which added
// its full zipped size to every download whether or not someone ever turned
// the VPN on. It's fetched here instead, once, the first time the VPN
// feature actually runs, and cached in the same ProgramData folder after
// that — so the installer itself stays smaller.
function ensureXrayBinary() {
  const safeDir = getXraySafeDir();
  const destPath = path.join(safeDir, "xray.exe");
  if (fs.existsSync(destPath)) {
    return Promise.resolve({ safeDir, destPath });
  }
  return new Promise((resolve, reject) => {
    try {
      fs.mkdirSync(safeDir, { recursive: true });
    } catch (e) {
      return reject(new Error("Не удалось создать рабочую папку для Xray-core (" + safeDir + "): " + e.message));
    }
    const zipPath = path.join(safeDir, "xray-download.zip");
    const download = (url, redirectsLeft = 5) => {
      const file = fs.createWriteStream(zipPath);
      https
        .get(url, (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
            res.resume();
            file.close();
            return download(res.headers.location, redirectsLeft - 1);
          }
          if (res.statusCode !== 200) {
            file.close();
            return reject(new Error("Не удалось скачать Xray-core (HTTP " + res.statusCode + ")"));
          }
          res.pipe(file);
          file.on("finish", () => {
            file.close(() => {
              // Windows ships Expand-Archive with PowerShell, so this avoids
              // pulling in a zip-extraction npm dependency just for this.
              const unzip = spawn("powershell.exe", [
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                `Expand-Archive -LiteralPath '${zipPath}' -DestinationPath '${safeDir}' -Force`
              ]);
              unzip.on("error", (err) => reject(new Error("Не удалось распаковать Xray-core: " + err.message)));
              unzip.on("exit", (code) => {
                try {
                  fs.unlinkSync(zipPath);
                } catch (e) {
                  /* ignore */
                }
                if (code !== 0) {
                  return reject(new Error("Распаковка Xray-core завершилась с ошибкой (код " + code + ")"));
                }
                if (!fs.existsSync(destPath)) {
                  return reject(new Error("Xray-core скачан, но xray.exe не найден после распаковки."));
                }
                resolve({ safeDir, destPath });
              });
            });
          });
        })
        .on("error", (err) => {
          file.close();
          reject(new Error("Не удалось скачать Xray-core: " + err.message));
        });
    };
    download(XRAY_DOWNLOAD_URL);
  });
}

function stopXray() {
  if (xrayProcess) {
    try {
      xrayProcess.kill();
    } catch (e) {
      /* ignore */
    }
    xrayProcess = null;
  }
}

function startXray(vlessUri) {
  return new Promise((resolve, reject) => {
    let config;
    try {
      config = buildXrayConfig(vlessUri, XRAY_SOCKS_PORT);
    } catch (e) {
      return reject(e);
    }
    ensureXrayBinary()
      .then((staged) => {
        const configPath = path.join(staged.safeDir, "xray-config.json");
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

        stopXray();
        xrayProcess = spawn(staged.destPath, ["-config", configPath], {
          stdio: ["ignore", "pipe", "pipe"],
          cwd: staged.safeDir
        });
        let settled = false;
        xrayProcess.on("error", (err) => {
          if (!settled) {
            settled = true;
            xrayProcess = null;
            reject(new Error("Не удалось запустить Xray-core: " + err.message));
          }
        });
        xrayProcess.stderr.on("data", (d) => {
          if (!settled && /fatal|error/i.test(String(d))) {
            settled = true;
            reject(new Error(String(d).slice(0, 300)));
          }
        });
        xrayProcess.on("exit", (code) => {
          if (!settled && code !== 0) {
            settled = true;
            reject(new Error("Xray-core завершился с ошибкой (код " + code + ")"));
          }
        });
        setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve();
          }
        }, 1200);
      })
      .catch(reject);
  });
}

// ---- Tor support ("Приватность и анонимность" tab) ----
// Modern Tor Expert Bundle releases (0.4.8.13+, shipped with Tor Browser 14+)
// dropped Windows 7 support the same way current Xray-core builds did, so
// this pins to the last build the Tor Project themselves kept maintaining
// specifically for Windows 7/8/8.1: the "13.5.x legacy" channel. 13.5.29 is
// its final release (Nov 2026) before that channel was retired.
const TOR_SOCKS_PORT = 11081;
const TOR_BUNDLE_VERSION = "13.5.29";
const TOR_DOWNLOAD_URL =
  `https://dist.torproject.org/torbrowser/${TOR_BUNDLE_VERSION}/tor-expert-bundle-windows-i686-${TOR_BUNDLE_VERSION}.tar.gz`;
let torProcess = null;
let torConnected = false;

// Same ASCII-only-path reasoning as getXraySafeDir() above — a Cyrillic
// Windows username in the path breaks Node's child_process.spawn on Windows.
function getTorSafeDir() {
  const base = process.env.ProgramData || process.env.TEMP || process.env.TMP || "C:\\";
  return path.join(base, "ANsearchTor");
}

function ensureTorBinary() {
  const safeDir = getTorSafeDir();
  const destPath = path.join(safeDir, "Tor", "tor.exe");
  if (fs.existsSync(destPath)) {
    return Promise.resolve({ safeDir, destPath });
  }
  return new Promise((resolve, reject) => {
    try {
      fs.mkdirSync(safeDir, { recursive: true });
    } catch (e) {
      return reject(new Error("Не удалось создать рабочую папку для Tor (" + safeDir + "): " + e.message));
    }
    const archivePath = path.join(safeDir, "tor-download.tar.gz");
    // dist.torproject.org gets mid-download connection resets for some
    // users (ISP-level interference with Tor Project domains specifically,
    // common in some countries) — one retry on a fresh TCP connection often
    // gets through even when the first attempt didn't, so don't give up
    // after a single ECONNRESET. If the user already has the VPN/Xray proxy
    // running, route this download through it too, same as the AI-assistant
    // requests do, since that sidesteps the interference entirely.
    const maxAttempts = 3;
    const download = (url, attempt = 1, redirectsLeft = 5) => {
      const file = fs.createWriteStream(archivePath);
      const agent =
        store.get("vpnEnabled") && xrayProcess ? new SocksProxyAgent(`socks5h://127.0.0.1:${XRAY_SOCKS_PORT}`) : undefined;
      const onFailure = (err) => {
        file.close(() => {
          try {
            fs.unlinkSync(archivePath);
          } catch (e) {
            /* ignore */
          }
          if (attempt < maxAttempts) {
            setTimeout(() => download(url, attempt + 1, redirectsLeft), 1500 * attempt);
          } else {
            reject(new Error("Не удалось скачать Tor: " + err.message));
          }
        });
      };
      https
        .get(url, { agent }, (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
            res.resume();
            file.close();
            return download(res.headers.location, attempt, redirectsLeft - 1);
          }
          if (res.statusCode !== 200) {
            file.close();
            return reject(new Error("Не удалось скачать Tor (HTTP " + res.statusCode + ")"));
          }
          res.pipe(file);
          res.on("error", onFailure);
          file.on("finish", () => {
            file.close(async () => {
              try {
                // .tar.gz (not .zip, like Xray) is what the Tor Project ships
                // its Expert Bundle as, so Expand-Archive won't open it — the
                // "tar" npm package (pure JS, no native build step) does.
                const tar = require("tar");
                await tar.x({ file: archivePath, cwd: safeDir });
              } catch (e) {
                return reject(new Error("Не удалось распаковать Tor: " + e.message));
              }
              try {
                fs.unlinkSync(archivePath);
              } catch (e) {
                /* ignore */
              }
              if (!fs.existsSync(destPath)) {
                return reject(new Error("Tor скачан, но tor.exe не найден после распаковки."));
              }
              resolve({ safeDir, destPath });
            });
          });
        })
        .on("error", onFailure);
    };
    download(TOR_DOWNLOAD_URL);
  });
}

function stopTor() {
  if (torProcess) {
    try {
      torProcess.kill();
    } catch (e) {
      /* ignore */
    }
    torProcess = null;
  }
  torConnected = false;
}

function startTor() {
  return new Promise((resolve, reject) => {
    ensureTorBinary()
      .then((staged) => {
        const dataDir = path.join(staged.safeDir, "data");
        try {
          fs.mkdirSync(dataDir, { recursive: true });
        } catch (e) {
          /* ignore, Tor will complain itself if this is really a problem */
        }
        const torrcPath = path.join(staged.safeDir, "torrc");
        fs.writeFileSync(
          torrcPath,
          `SocksPort 127.0.0.1:${TOR_SOCKS_PORT}\nDataDirectory ${dataDir}\nAvoidDiskWrites 1\n`
        );

        stopTor();
        torProcess = spawn(staged.destPath, ["-f", torrcPath], {
          stdio: ["ignore", "pipe", "pipe"],
          cwd: path.dirname(staged.destPath)
        });
        let settled = false;
        torProcess.on("error", (err) => {
          if (!settled) {
            settled = true;
            torProcess = null;
            reject(new Error("Не удалось запустить Tor: " + err.message));
          }
        });
        const onOutput = (d) => {
          const text = String(d);
          if (!settled && /bootstrapped 100%/i.test(text)) {
            settled = true;
            torConnected = true;
            resolve();
          }
          if (!settled && /\[err(or)?\]/i.test(text)) {
            settled = true;
            reject(new Error(text.slice(0, 300)));
          }
        };
        torProcess.stdout.on("data", onOutput);
        torProcess.stderr.on("data", onOutput);
        torProcess.on("exit", (code) => {
          torConnected = false;
          if (!settled && code !== 0) {
            settled = true;
            reject(new Error("Tor завершился с ошибкой (код " + code + ")"));
          }
        });
        // Bootstrapping a fresh circuit can take a while, especially on a
        // slow/old machine — give it noticeably longer than Xray's 1.2s.
        setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(new Error("Tor не подключился за отведённое время. Попробуй ещё раз."));
          }
        }, 45000);
      })
      .catch(reject);
  });
}

async function applyPrivacyState() {
  const enabled = store.get("torEnabled");
  const ses = session.fromPartition("persist:ansearch");

  if (!enabled) {
    if (torConnected) ses.setProxy({ proxyRules: "" });
    stopTor();
    return;
  }

  // Tor and VPN/proxy both reroute the same session's traffic through
  // setProxy() — only one can actually be in effect, so turning Tor on
  // turns the other off first.
  if (store.get("vpnEnabled")) {
    store.set("vpnEnabled", false);
    stopXray();
  }
  await startTor();
  ses.setProxy({ proxyRules: `socks5://127.0.0.1:${TOR_SOCKS_PORT}` });
}

async function applyVpnState() {
  const enabled = store.get("vpnEnabled");
  const vlessUri = store.get("vlessUri");
  const proxy = store.get("proxy") || {};
  const ses = session.fromPartition("persist:ansearch");

  if (!enabled) {
    ses.setProxy({ proxyRules: "" });
    stopXray();
    return;
  }

  // Mirror of the check in applyPrivacyState(): the two features share the
  // same session proxy, so only one can be active.
  if (store.get("torEnabled")) {
    store.set("torEnabled", false);
    stopTor();
  }

  if (vlessUri) {
    await startXray(vlessUri);
    ses.setProxy({ proxyRules: `socks5://127.0.0.1:${XRAY_SOCKS_PORT}` });
  } else if (proxy.server) {
    const scheme = proxy.type === "socks5" ? "socks5" : proxy.type || "http";
    ses.setProxy({ proxyRules: `${scheme}://${proxy.server}` });
  } else {
    throw new Error("Укажи VLESS-ссылку или адрес прокси в Настройках.");
  }
}

// ---- Free public VLESS auto-connect ----
// Lets the "fake IP" button actually reroute traffic through a random server
// pulled from an open, community-maintained list of free VLESS configs,
// instead of only displaying a made-up value. Free public servers are
// unverified third parties — slower and less trustworthy than a paid VPN —
// so several candidates are tried in a row until one actually works.
const FREE_VLESS_LIST_URLS = [
  "https://raw.githubusercontent.com/barry-far/V2ray-config/main/Splitted-By-Protocol/vless.txt",
  "https://raw.githubusercontent.com/Epodonios/v2ray-configs/main/Splitted-By-Protocol/vless.txt",
  "https://raw.githubusercontent.com/Delta-Kronecker/V2ray-Config/refs/heads/main/config/protocols/vless.txt"
];

function fetchText(url, redirectsLeft = 4) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { "User-Agent": "ANsearch" }, timeout: 8000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        return resolve(fetchText(new URL(res.headers.location, url).toString(), redirectsLeft - 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error("HTTP " + res.statusCode));
      }
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve(data));
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
}

async function fetchFreeVlessUris() {
  let lastErr;
  for (const url of FREE_VLESS_LIST_URLS) {
    try {
      const text = await fetchText(url);
      const uris = text
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.startsWith("vless://"));
      if (uris.length) return uris;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("список пуст");
}

function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function testProxyConnectivity(timeoutMs) {
  return new Promise((resolve, reject) => {
    const agent = new SocksProxyAgent(`socks5h://127.0.0.1:${XRAY_SOCKS_PORT}`);
    const req = https.get("https://api.ipify.org/?format=json", { agent, timeout: timeoutMs }, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.ip) resolve(parsed.ip);
          else reject(new Error("пустой ответ"));
        } catch (e) {
          reject(new Error("неверный ответ сервиса проверки IP"));
        }
      });
    });
    req.on("timeout", () => req.destroy(new Error("сервер не отвечает")));
    req.on("error", reject);
  });
}

async function connectToFreeVlessServer() {
  let candidates;
  try {
    candidates = shuffleArray(await fetchFreeVlessUris());
  } catch (e) {
    throw new Error("Не удалось скачать список бесплатных серверов: " + e.message);
  }
  if (!candidates.length) throw new Error("Список бесплатных серверов оказался пустым.");

  const maxAttempts = Math.min(candidates.length, 8);
  let lastErr = "сервер не ответил";
  for (let i = 0; i < maxAttempts; i++) {
    const uri = candidates[i];
    try {
      await startXray(uri);
      const ip = await testProxyConnectivity(6000);
      store.set("vlessUri", uri);
      store.set("vpnEnabled", true);
      session.fromPartition("persist:ansearch").setProxy({ proxyRules: `socks5://127.0.0.1:${XRAY_SOCKS_PORT}` });
      return { ip };
    } catch (e) {
      lastErr = e.message;
      stopXray();
    }
  }
  throw new Error(
    `Не удалось подключиться ни к одному из ${maxAttempts} бесплатных серверов (последняя ошибка: ${lastErr}). Список часто обновляется — попробуй ещё раз чуть позже.`
  );
}

function captureActiveTabScreenshot() {
  return new Promise((resolve) => {
    const active = tabs.find((t) => t.id === activeTabId);
    if (!active || !active.view) return resolve(null);
    active.view.webContents
      .capturePage()
      .then((img) => resolve(img.toDataURL()))
      .catch(() => resolve(null));
  });
}

function httpsPostJson(hostname, path_, headers, bodyObj) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(bodyObj);
    // Route through the same VLESS/Xray-core SOCKS5 proxy the browser uses,
    // so the AI assistant also works for providers blocked without a VPN —
    // otherwise this Node-level request would bypass session.setProxy()
    // entirely and go out directly.
    const agent =
      store.get("vpnEnabled") && xrayProcess
        ? new SocksProxyAgent(`socks5h://127.0.0.1:${XRAY_SOCKS_PORT}`)
        : undefined;
    const req = https.request(
      {
        hostname,
        path: path_,
        method: "POST",
        agent,
        headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body), ...headers }
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(data);
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(parsed);
            else reject(new Error(parsed.error?.message || `HTTP ${res.statusCode}`));
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

// Given to every AI provider as a system prompt so it actually knows
// ANsearch's own features and can point to the right setting instead of
// guessing or answering as a generic assistant. Keep this in sync with
// what settings.html / home.html actually have.
const AI_SYSTEM_PROMPT = `Ты — встроенный ИИ-помощник браузера ANsearch (Another search). Отвечай по-русски, по делу, и представляйся как «ИИ-помощник ANsearch», а не как ChatGPT/Claude/Gemini и т.п. — какая бы модель ни стояла внутри, для пользователя это часть ANsearch.

Что такое ANsearch: собственный браузер на Electron/Chromium, собран для старого компьютера (Windows 7, 32-бит), поэтому некоторые современные веб-технологии и программы (например, Claude Code) в этой системе не работают.

Устройство окна браузера:
- Вкладки сверху, кнопка "+" создаёт новую вкладку; есть приватные вкладки (кнопка "Приват").
- Новая вкладка открывает свой собственный Главный экран (не просто поисковик): по центру надпись "AN search", часы, строка поиска, плитки-ярлыки на сайты и круглая кнопка в углу, которая открывает этот же ИИ-чат. Кнопка "Настроить" в правом верхнем углу главного экрана открывает панель, где можно: поставить своё фото фоном и настроить размытие, включить/выключить часы, а плитки-ярлыки добавляются через "+" и удаляются крестиком.
- Адресная строка одновременно поисковая: если ввести не похожее на сайт — уйдёт в поиск.
- Кнопка VPN включает/выключает впн через встроенный Xray-core (VLESS-протокол). Если VPN не включается — проблема обычно в самой VLESS-ссылке или сервере, а не в коде.
- Кнопка "ИИ" открывает этот чат из любой вкладки.

Окно "Настройки" (отдельная кнопка "Меню" → Настройки), разделы:
- Общие: тёмная тема, блокировщик рекламы, аппаратное ускорение (GPU, иногда помогает выключить при тормозах/чёрном экране на слабом ПК), принудительная тёмная тема для самих сайтов (нужен перезапуск), макс. число активных вкладок (остальные "замораживаются" для экономии памяти — это важно, т.к. у пользователя всего 2 ГБ ОЗУ), домашняя страница/поисковик.
- Внешний вид: цвет акцента (влияет на подсветку элементов интерфейса и в т.ч. на главном экране) и поле "свой CSS" для самостоятельной тонкой настройки вида.
- VPN / Прокси: VLESS-ссылка и ручные настройки адреса/типа прокси, а также кнопка "Подключиться к бесплатному серверу" — она сама скачивает открытый список бесплатных публичных VLESS-серверов, перебирает их и подключается к первому рабочему (реально меняет внешний IP, показывает его после подключения). Такие бесплатные сервера неофициальные и иногда недоступны/медленные — тогда стоит предложить нажать кнопку ещё раз (список часто обновляется) или вставить свою VLESS-ссылку вручную.
- ИИ-помощник: выбор провайдера (Groq — бесплатно без карты и телефона, но только через VPN не из РФ; Google Gemini — тоже бесплатно, но часто блокирует регион РФ даже через VPN; Anthropic/OpenAI — платные по API, не то же самое, что подписки Claude Pro или ChatGPT Plus) и поле для API-ключа.
- Расширения: можно подключить распакованное Chrome-расширение по папке на диске.
- Закладки и История — стандартные списки.

Частые проблемы и что посоветовать:
- Ошибка ИИ "Forbidden" или "signup_blocked" — это блокировка по IP/стране у самого провайдера (Groq/Gemini), помогает включить VPN на не-российский сервер; у Groq отдельно от этого есть анти-фрод блокировка некоторых VPN-адресов именно при регистрации (не при обычных запросах).
- Если после новой сборки ничего не поменялось — скорее всего установщик просто не обновил файлы; посоветуй удалить старую версию ANsearch перед установкой новой.
- Если просят открыть что-то в настройках, или изменить поведение (акцент, фон, ярлыки, VPN, провайдера ИИ) — объясняй короткими шагами, в какое окно и раздел зайти, и что именно нажать/вписать. Если это требует правки самого кода (а не настройки), честно скажи, что это должен сделать разработчик, и предложи, что именно стоит попросить поменять.`;

async function askAi(message, screenshotDataUrl) {
  const provider = store.get("aiProvider") || "anthropic";
  const apiKey = store.get("aiApiKey");
  if (!apiKey) {
    throw new Error("API-ключ не задан. Открой Настройки → ИИ-помощник и вставь ключ.");
  }

  if (provider === "anthropic") {
    const content = [];
    if (screenshotDataUrl) {
      const base64 = screenshotDataUrl.split(",")[1];
      content.push({ type: "image", source: { type: "base64", media_type: "image/png", data: base64 } });
    }
    content.push({ type: "text", text: message || "Опиши, что видно на скриншоте, и предложи как помочь." });

    const resp = await httpsPostJson(
      "api.anthropic.com",
      "/v1/messages",
      { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      {
        model: "claude-sonnet-4-5",
        max_tokens: 1024,
        system: AI_SYSTEM_PROMPT,
        messages: [{ role: "user", content }]
      }
    );
    return resp.content?.map((c) => c.text).join("\n") || "(пустой ответ)";
  } else if (provider === "gemini") {
    const parts = [{ text: message || "Опиши, что видно на скриншоте, и предложи как помочь." }];
    if (screenshotDataUrl) {
      const base64 = screenshotDataUrl.split(",")[1];
      parts.push({ inline_data: { mime_type: "image/png", data: base64 } });
    }
    const resp = await httpsPostJson(
      "generativelanguage.googleapis.com",
      `/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {},
      {
        system_instruction: { parts: [{ text: AI_SYSTEM_PROMPT }] },
        contents: [{ parts }]
      }
    );
    return resp.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n") || "(пустой ответ)";
  } else if (provider === "groq") {
    // Groq's free tier needs no card and no phone number (just email/GitHub),
    // and its API is OpenAI-compatible, so this mirrors the openai branch
    // below with a different host/model. Groq retires model IDs on a
    // schedule (see console.groq.com/docs/deprecations) — both the old
    // text model and the old vision model used here were shut down, and
    // Groq currently has no reliably supported vision model, so screenshots
    // are described in text instead of sent as an image for this provider.
    let text = message || "Опиши, что видно на скриншоте, и предложи как помочь.";
    if (screenshotDataUrl) {
      text += "\n\n(Скриншот приложен, но провайдер Groq пока не поддерживает разбор изображений — опиши текстом, что нужно.)";
    }
    const resp = await httpsPostJson(
      "api.groq.com",
      "/openai/v1/chat/completions",
      { Authorization: `Bearer ${apiKey}` },
      {
        model: "openai/gpt-oss-120b",
        max_tokens: 1024,
        messages: [
          { role: "system", content: AI_SYSTEM_PROMPT },
          { role: "user", content: text }
        ]
      }
    );
    return resp.choices?.[0]?.message?.content || "(пустой ответ)";
  } else {
    const content = [];
    content.push({ type: "text", text: message || "Опиши, что видно на скриншоте, и предложи как помочь." });
    if (screenshotDataUrl) {
      content.push({ type: "image_url", image_url: { url: screenshotDataUrl } });
    }
    const resp = await httpsPostJson(
      "api.openai.com",
      "/v1/chat/completions",
      { Authorization: `Bearer ${apiKey}` },
      {
        model: "gpt-4o",
        max_tokens: 1024,
        messages: [
          { role: "system", content: AI_SYSTEM_PROMPT },
          { role: "user", content }
        ]
      }
    );
    return resp.choices?.[0]?.message?.content || "(пустой ответ)";
  }
}

app.whenReady().then(() => {
  createWindow();
  if (store.get("torEnabled")) {
    applyPrivacyState().catch((e) => console.error("Tor autostart failed:", e.message));
  } else {
    applyVpnState().catch((e) => console.error("VPN autostart failed:", e.message));
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

let readyToQuit = false;
app.on("before-quit", (e) => {
  stopXray();
  stopTor();
  if (readyToQuit || !store.get("clearDataOnExit")) return;
  // clearStorageData()/clearCache() are async, so the quit has to be held
  // up (preventDefault) and retried once they're done — otherwise Electron
  // tears the session down mid-clear and nothing actually gets wiped.
  e.preventDefault();
  store.set("history", []);
  const ses = session.fromPartition("persist:ansearch");
  Promise.resolve()
    .then(() => ses.clearStorageData())
    .then(() => ses.clearCache())
    .catch(() => {})
    .then(() => {
      readyToQuit = true;
      app.quit();
    });
});

// ---- IPC: window controls ----
ipcMain.on("window:minimize", () => mainWindow.minimize());
ipcMain.on("window:maximize", () => {
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
  layoutActiveView();
});
ipcMain.on("window:close", () => mainWindow.close());

// ---- IPC: tabs ----
ipcMain.on("tabs:create", (e, { url, isPrivate }) => createTab(url, isPrivate));
ipcMain.on("tabs:close", (e, { id }) => closeTab(id));
ipcMain.on("tabs:activate", (e, { id }) => switchTab(id));

ipcMain.on("nav:go", (e, { input }) => {
  const active = tabs.find((t) => t.id === activeTabId);
  if (!active || !active.view) return;
  let target = input.trim();
  const looksLikeUrl = /^https?:\/\//i.test(target) || /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(target);
  if (!looksLikeUrl) {
    // "Домашняя страница / поисковик" in Settings now actually drives this —
    // it used to be hardcoded to DuckDuckGo regardless of that setting.
    let engine = (store.get("homepage") || "https://duckduckgo.com/").trim();
    if (!/^https?:\/\//i.test(engine)) engine = "https://" + engine;
    if (!engine.endsWith("/")) engine += "/";
    target = engine + "?q=" + encodeURIComponent(target);
  } else if (!/^https?:\/\//i.test(target)) {
    target = "https://" + target;
  }
  active.view.webContents.loadURL(target);
});

ipcMain.on("nav:back", () => {
  const active = tabs.find((t) => t.id === activeTabId);
  if (active && active.view && active.view.webContents.canGoBack()) active.view.webContents.goBack();
});
ipcMain.on("nav:forward", () => {
  const active = tabs.find((t) => t.id === activeTabId);
  if (active && active.view && active.view.webContents.canGoForward()) active.view.webContents.goForward();
});
ipcMain.on("nav:reload", () => {
  const active = tabs.find((t) => t.id === activeTabId);
  if (active && active.view) active.view.webContents.reload();
});

// ---- IPC: settings ----
ipcMain.handle("settings:get", () => store.store);
ipcMain.on("settings:set", (e, { key, value }) => {
  store.set(key, value);
  if (key === "gpuEnabled") {
    dialog.showMessageBox(mainWindow, {
      message: "Изменение GPU вступит в силу после перезапуска ANsearch.",
      buttons: ["ОК"]
    });
  }
  if (key === "maxActiveTabs") enforceTabLimit();
  if (["webrtcLeakProtection", "spoofUserAgent", "strictReferrerPolicy"].includes(key)) {
    reapplyPrivacyHardeningEverywhere();
  }
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("settings:updated");
});

// ---- IPC: saved logins ----
ipcMain.handle("credentials:getForOrigin", (e, origin) => getLoginsForOrigin(origin));
ipcMain.handle("credentials:save", (e, { origin, username, password }) => {
  if (!store.get("rememberLogins")) return { ok: false };
  try {
    saveLoginCredential(origin, username, password);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});
ipcMain.handle("credentials:list", () =>
  (store.get("savedLogins") || []).map((l) => ({ origin: l.origin, username: l.username, updatedAt: l.updatedAt }))
);
ipcMain.handle("credentials:delete", (e, { origin, username }) => {
  const list = (store.get("savedLogins") || []).filter((l) => !(l.origin === origin && l.username === username));
  store.set("savedLogins", list);
  return { ok: true };
});

// ---- IPC: home dashboard ----
ipcMain.handle("home:chooseBackground", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Выберите фон для главного экрана",
    properties: ["openFile"],
    filters: [{ name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp", "gif"] }]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  const ext = path.extname(filePath).slice(1).toLowerCase();
  const mime = ext === "jpg" ? "jpeg" : ext;
  const data = fs.readFileSync(filePath);
  const dataUrl = `data:image/${mime};base64,${data.toString("base64")}`;
  store.set("homeBackground", dataUrl);
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("settings:updated");
  return dataUrl;
});

// ---- IPC: bookmarks ----
ipcMain.handle("bookmarks:list", () => store.get("bookmarks"));
ipcMain.on("bookmarks:add", (e, { url, title }) => {
  const bookmarks = store.get("bookmarks");
  if (!bookmarks.some((b) => b.url === url)) {
    bookmarks.unshift({ url, title: title || url, ts: Date.now() });
    store.set("bookmarks", bookmarks);
  }
});
ipcMain.on("bookmarks:remove", (e, { url }) => {
  store.set("bookmarks", store.get("bookmarks").filter((b) => b.url !== url));
});

// ---- IPC: history ----
ipcMain.handle("history:list", () => store.get("history"));
ipcMain.on("history:clear", () => store.set("history", []));

// ---- IPC: extensions ----
ipcMain.handle("extensions:list", () => store.get("extensions"));
ipcMain.handle("extensions:add", async () => {
  const result = await dialog.showOpenDialog(mainWindow, { properties: ["openDirectory"] });
  if (result.canceled || !result.filePaths[0]) return null;
  const folder = result.filePaths[0];
  try {
    const ext = await session.fromPartition("persist:ansearch").loadExtension(folder, { allowFileAccess: true });
    const extensions = store.get("extensions");
    extensions.push({ path: folder, name: ext.name, id: ext.id });
    store.set("extensions", extensions);
    return { ok: true, name: ext.name };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});
ipcMain.on("extensions:remove", (e, { id }) => {
  try {
    session.fromPartition("persist:ansearch").removeExtension(id);
  } catch (err) {
    /* ignore */
  }
  store.set("extensions", store.get("extensions").filter((x) => x.id !== id));
});

ipcMain.on("shell:openExternal", (e, url) => shell.openExternal(url));

// ---- IPC: child windows ----
ipcMain.on("window:openSettings", () => openOrFocusInternalTab(SETTINGS_URL));
ipcMain.on("window:openAi", () => openOrFocusInternalTab(AI_URL));

// ---- IPC: VPN ----
ipcMain.handle("vpn:getStatus", () => ({
  enabled: store.get("vpnEnabled"),
  proxy: store.get("proxy"),
  vlessUri: store.get("vlessUri")
}));
ipcMain.handle("vpn:toggle", async () => {
  const vlessUri = store.get("vlessUri");
  const proxy = store.get("proxy") || {};
  if (!vlessUri && !proxy.server) {
    return { ok: false, error: "Сначала укажи VLESS-ссылку или адрес прокси в Настройках." };
  }
  const next = !store.get("vpnEnabled");
  store.set("vpnEnabled", next);
  try {
    await applyVpnState();
    return { ok: true, enabled: next };
  } catch (e) {
    store.set("vpnEnabled", false);
    await applyVpnState().catch(() => {});
    return { ok: false, error: e.message };
  }
});
ipcMain.handle("vpn:useFreeServer", async () => {
  try {
    const result = await connectToFreeVlessServer();
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("settings:updated");
    return { ok: true, ip: result.ip };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

// ---- IPC: Privacy / Tor ----
ipcMain.handle("privacy:getStatus", () => ({
  enabled: store.get("torEnabled"),
  connected: torConnected
}));
ipcMain.handle("privacy:toggleTor", async () => {
  const next = !store.get("torEnabled");
  store.set("torEnabled", next);
  try {
    await applyPrivacyState();
    return { ok: true, enabled: next };
  } catch (e) {
    store.set("torEnabled", false);
    await applyPrivacyState().catch(() => {});
    return { ok: false, error: e.message };
  }
});

// ---- IPC: downloads ----
ipcMain.handle("downloads:list", () => downloads);
ipcMain.on("downloads:openFile", (e, id) => {
  const d = downloads.find((x) => x.id === id);
  if (d && d.savePath) shell.openPath(d.savePath);
});
ipcMain.on("downloads:openFolder", (e, id) => {
  const d = downloads.find((x) => x.id === id);
  if (d && d.savePath) shell.showItemInFolder(d.savePath);
});
ipcMain.on("downloads:clear", () => {
  downloads.length = 0;
  sendDownloadsUpdate();
});

// ---- IPC: screenshot ----
ipcMain.handle("screenshot:captureActiveTab", () => captureActiveTabScreenshot());

// ---- IPC: AI ----
ipcMain.handle("ai:send", async (e, { message, screenshotDataUrl }) => {
  try {
    const text = await askAi(message, screenshotDataUrl);
    return { ok: true, text };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
});
