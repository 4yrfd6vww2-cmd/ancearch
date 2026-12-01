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
    aiSend: (message, screenshotDataUrl) => ipcRenderer.invoke("ai:send", { message, screenshotDataUrl }),

    // saved logins management (Privacy tab)
    listCredentials: () => ipcRenderer.invoke("credentials:list"),
    deleteCredential: (origin, username) => ipcRenderer.invoke("credentials:delete", { origin, username })
  });
}

// ---- "Remember login info" autofill/capture ----
// Runs in every ordinary web page (not our own trusted UI pages). Preload
// keeps DOM access even with contextIsolation on, so this can watch/fill
// real login forms directly without exposing anything to the page's own JS.
if (!isTrustedPage && (location.protocol === "http:" || location.protocol === "https:")) {
  const PASSWORD_SELECTOR = 'input[type="password"]';
  const USERNAME_SELECTOR =
    'input[type="email"], input[type="text"], input[autocomplete="username"], input[name*="user" i], input[name*="login" i], input[name*="email" i]';

  function findUsernameFieldFor(passwordField) {
    const form = passwordField.closest("form");
    const scope = form || document;
    const candidates = Array.from(scope.querySelectorAll(USERNAME_SELECTOR));
    // Prefer the field that comes right before the password field in the DOM.
    let best = null;
    for (const el of candidates) {
      if (el.compareDocumentPosition(passwordField) & Node.DOCUMENT_POSITION_FOLLOWING) best = el;
    }
    return best || candidates[0] || null;
  }

  let cachedAccounts = null; // fetched lazily, once per page load
  async function getAccountsForThisOrigin() {
    if (cachedAccounts) return cachedAccounts;
    try {
      const settings = await ipcRenderer.invoke("settings:get");
      if (!settings.rememberLogins) {
        cachedAccounts = [];
      } else {
        cachedAccounts = await ipcRenderer.invoke("credentials:getForOrigin", location.origin);
      }
    } catch (e) {
      cachedAccounts = [];
    }
    return cachedAccounts;
  }

  let pickerEl = null;
  function closePicker() {
    if (pickerEl) {
      pickerEl.remove();
      pickerEl = null;
    }
  }
  function showAccountPicker(anchorField, usernameField, accounts) {
    closePicker();
    const rect = anchorField.getBoundingClientRect();
    pickerEl = document.createElement("div");
    pickerEl.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.bottom + 4}px;z-index:2147483647;background:#1e1f22;color:#ececee;border:1px solid #3a3b40;border-radius:6px;font:13px sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.4);overflow:hidden;min-width:${Math.max(rect.width, 160)}px;`;
    accounts.forEach((acc) => {
      const row = document.createElement("div");
      row.textContent = acc.username;
      row.style.cssText = "padding:8px 12px;cursor:pointer;";
      row.addEventListener("mouseenter", () => (row.style.background = "#2c2d31"));
      row.addEventListener("mouseleave", () => (row.style.background = ""));
      row.addEventListener("mousedown", (e) => {
        e.preventDefault();
        if (usernameField) {
          usernameField.value = acc.username;
          usernameField.dispatchEvent(new Event("input", { bubbles: true }));
        }
        anchorField.value = acc.password;
        anchorField.dispatchEvent(new Event("input", { bubbles: true }));
        closePicker();
      });
      pickerEl.appendChild(row);
    });
    document.body.appendChild(pickerEl);
  }

  document.addEventListener(
    "focusin",
    async (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement)) return;
      const isPasswordField = target.matches(PASSWORD_SELECTOR);
      const isUsernameField = target.matches(USERNAME_SELECTOR);
      if (!isPasswordField && !isUsernameField) return;
      const accounts = await getAccountsForThisOrigin();
      if (!accounts.length) return;
      const passwordField = isPasswordField ? target : document.querySelector(PASSWORD_SELECTOR);
      if (!passwordField) return;
      const usernameField = isUsernameField ? target : findUsernameFieldFor(passwordField);
      if (accounts.length === 1 && !passwordField.value) {
        // Exactly one saved account — just fill it in, no need to click.
        if (usernameField) {
          usernameField.value = accounts[0].username;
          usernameField.dispatchEvent(new Event("input", { bubbles: true }));
        }
        passwordField.value = accounts[0].password;
        passwordField.dispatchEvent(new Event("input", { bubbles: true }));
      } else if (accounts.length > 1) {
        showAccountPicker(passwordField, usernameField, accounts);
      }
    },
    true
  );
  document.addEventListener("focusout", (e) => {
    // Give a click on the picker a chance to register before it's torn down.
    setTimeout(() => {
      if (pickerEl && !pickerEl.contains(document.activeElement)) closePicker();
    }, 150);
  });

  document.addEventListener(
    "submit",
    (e) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      const passwordField = form.querySelector(PASSWORD_SELECTOR);
      if (!passwordField || !passwordField.value) return;
      const usernameField = findUsernameFieldFor(passwordField);
      if (!usernameField || !usernameField.value) return;
      ipcRenderer.invoke("credentials:save", {
        origin: location.origin,
        username: usernameField.value,
        password: passwordField.value
      });
      cachedAccounts = null; // stale after a save — refetch next time it's needed
    },
    true
  );
}
