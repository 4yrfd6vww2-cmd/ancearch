function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

let currentLang = "ru";
function t(key) {
  return (typeof ANSEARCH_I18N !== "undefined" && ANSEARCH_I18N[key]) ? ANSEARCH_I18N[key][currentLang] : key;
}

// ---- tab navigation ----
document.querySelectorAll(".navItem").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".navItem").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".settingsPanel").forEach((p) => p.classList.add("hidden"));
    btn.classList.add("active");
    document.querySelector(`.settingsPanel[data-panel="${btn.dataset.tab}"]`).classList.remove("hidden");
  });
});

// ---- visual style picker ----
document.querySelectorAll(".styleOption").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".styleOption").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    window.ansearch.setSetting("visualStyle", btn.dataset.style);
    applyVisualStyle(btn.dataset.style);
  });
});
function applyVisualStyle(style) {
  document.body.classList.remove("style-liquidGlass", "style-nothingUi");
  if (style === "liquidGlass" || style === "nothingUi") document.body.classList.add("style-" + style);
}

// ---- free public VLESS auto-connect — actually reroutes traffic, not cosmetic ----
// Holds the real detected IP (not a translated label) so switching language
// can tell the two apart and re-render correctly either way.
let connectedFakeIp = null;
function renderFakeIpValue() {
  document.getElementById("fakeIpValue").textContent = connectedFakeIp || t("fakeIpNone");
}
document.getElementById("generateFakeIpBtn").onclick = async (e) => {
  const btn = e.target;
  const prevLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = t("fakeIpConnecting");
  document.getElementById("fakeIpValue").textContent = t("fakeIpConnecting");
  try {
    const res = await window.ansearch.useFreeVpnServer();
    if (res.ok) {
      connectedFakeIp = res.ip;
    } else {
      connectedFakeIp = null;
      alert(res.error);
    }
  } finally {
    renderFakeIpValue();
    btn.disabled = false;
    btn.textContent = prevLabel;
  }
};
document.getElementById("clearFakeIpBtn").onclick = async () => {
  const status = await window.ansearch.getVpnStatus();
  if (status.enabled) await window.ansearch.toggleVpn();
  connectedFakeIp = null;
  renderFakeIpValue();
};

// ---- Tor ("Приватность и анонимность") ----
async function renderTorStatus() {
  const status = await window.ansearch.getPrivacyStatus();
  const valueEl = document.getElementById("torStatusValue");
  const btn = document.getElementById("toggleTorBtn");
  if (status.enabled && status.connected) {
    valueEl.textContent = t("torStatusOn");
    btn.textContent = t("torToggleOff");
  } else if (status.enabled) {
    valueEl.textContent = t("torStatusConnecting");
    btn.textContent = t("torToggleOff");
  } else {
    valueEl.textContent = t("torStatusOff");
    btn.textContent = t("torToggleOn");
  }
  return status;
}
document.getElementById("toggleTorBtn").onclick = async (e) => {
  const btn = e.target;
  btn.disabled = true;
  const turningOn = !(await window.ansearch.getPrivacyStatus()).enabled;
  if (turningOn) document.getElementById("torStatusValue").textContent = t("torStatusConnecting");
  try {
    const res = await window.ansearch.toggleTor();
    if (!res.ok) alert(res.error);
  } finally {
    await renderTorStatus();
    btn.disabled = false;
  }
};

// ---- language ----
document.getElementById("languageSelect").onchange = (e) => {
  window.ansearch.setSetting("uiLanguage", e.target.value);
  currentLang = e.target.value;
  applyI18n(currentLang);
  renderFakeIpValue();
  renderTorStatus();
};

async function load() {
  const s = await window.ansearch.getSettings();
  currentLang = s.uiLanguage === "en" ? "en" : "ru";
  document.body.classList.toggle("dark", s.theme === "dark");
  applyVisualStyle(s.visualStyle);
  applyI18n(currentLang);

  document.getElementById("languageSelect").value = currentLang;
  document.getElementById("themeToggle").checked = s.theme === "dark";
  document.getElementById("adblockToggle").checked = !!s.adblockEnabled;
  document.getElementById("gpuToggle").checked = s.gpuEnabled !== false;
  document.getElementById("forceDarkToggle").checked = !!s.forceDarkWebsites;
  document.getElementById("maxTabsInput").value = s.maxActiveTabs || 6;
  document.getElementById("homepageInput").value = s.homepage || "";
  document.getElementById("accentColorInput").value = s.accentColor || (s.theme === "dark" ? "#ececee" : "#15151a");
  document.getElementById("customCssInput").value = s.customCss || "";
  document.getElementById("proxyServer").value = (s.proxy && s.proxy.server) || "";
  document.getElementById("proxyType").value = (s.proxy && s.proxy.type) || "socks5";
  document.getElementById("vlessUri").value = s.vlessUri || "";
  document.getElementById("aiProvider").value = s.aiProvider || "groq";
  document.getElementById("aiApiKey").value = s.aiApiKey || "";
  renderFakeIpValue();
  renderTorStatus();

  document.getElementById("webrtcProtectionToggle").checked = s.webrtcLeakProtection !== false;
  document.getElementById("referrerPolicyToggle").checked = s.strictReferrerPolicy !== false;
  document.getElementById("spoofUaToggle").checked = !!s.spoofUserAgent;
  document.getElementById("clearOnExitToggle").checked = !!s.clearDataOnExit;
  document.getElementById("rememberLoginsToggle").checked = !!s.rememberLogins;
  refreshSavedLogins();

  document.querySelectorAll(".styleOption").forEach((b) => {
    b.classList.toggle("active", (s.visualStyle || "minimal") === b.dataset.style);
  });

  refreshBookmarks();
  refreshHistory();
  refreshExtensions();
}

document.getElementById("themeToggle").onchange = (e) => window.ansearch.setSetting("theme", e.target.checked ? "dark" : "light");
document.getElementById("adblockToggle").onchange = (e) => window.ansearch.setSetting("adblockEnabled", e.target.checked);
document.getElementById("gpuToggle").onchange = (e) => window.ansearch.setSetting("gpuEnabled", e.target.checked);
document.getElementById("forceDarkToggle").onchange = (e) => {
  window.ansearch.setSetting("forceDarkWebsites", e.target.checked);
  alert("Изменение вступит в силу после перезапуска ANsearch. / Restart ANsearch for this to take effect.");
};
document.getElementById("maxTabsInput").onchange = (e) => window.ansearch.setSetting("maxActiveTabs", parseInt(e.target.value, 10) || 6);

document.getElementById("webrtcProtectionToggle").onchange = (e) => window.ansearch.setSetting("webrtcLeakProtection", e.target.checked);
document.getElementById("referrerPolicyToggle").onchange = (e) => window.ansearch.setSetting("strictReferrerPolicy", e.target.checked);
document.getElementById("spoofUaToggle").onchange = (e) => window.ansearch.setSetting("spoofUserAgent", e.target.checked);
document.getElementById("clearOnExitToggle").onchange = (e) => window.ansearch.setSetting("clearDataOnExit", e.target.checked);
document.getElementById("rememberLoginsToggle").onchange = (e) => window.ansearch.setSetting("rememberLogins", e.target.checked);

document.getElementById("saveHomepageBtn").onclick = () => {
  let url = document.getElementById("homepageInput").value.trim();
  if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
  window.ansearch.setSetting("homepage", url || "https://duckduckgo.com/");
};

document.getElementById("saveAppearanceBtn").onclick = () => {
  window.ansearch.setSetting("accentColor", document.getElementById("accentColorInput").value);
  window.ansearch.setSetting("customCss", document.getElementById("customCssInput").value);
};
document.getElementById("resetAccentBtn").onclick = () => {
  window.ansearch.setSetting("accentColor", "");
  load();
};

document.getElementById("saveVlessBtn").onclick = () => {
  window.ansearch.setSetting("vlessUri", document.getElementById("vlessUri").value.trim());
};

document.getElementById("saveProxyBtn").onclick = () => {
  window.ansearch.setSetting("proxy", {
    server: document.getElementById("proxyServer").value.trim(),
    type: document.getElementById("proxyType").value
  });
};

document.getElementById("saveAiBtn").onclick = () => {
  window.ansearch.setSetting("aiProvider", document.getElementById("aiProvider").value);
  window.ansearch.setSetting("aiApiKey", document.getElementById("aiApiKey").value.trim());
};

async function refreshBookmarks() {
  const list = await window.ansearch.listBookmarks();
  const ul = document.getElementById("bookmarksList");
  ul.innerHTML = "";
  list.forEach((b) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${escapeHtml(b.title)}</span>`;
    li.onclick = () => window.ansearch.createTab(b.url);
    ul.appendChild(li);
  });
}

async function refreshHistory() {
  const list = await window.ansearch.listHistory();
  const ul = document.getElementById("historyList");
  ul.innerHTML = "";
  list.slice(0, 50).forEach((h) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${escapeHtml(h.title)}</span>`;
    li.onclick = () => window.ansearch.createTab(h.url);
    ul.appendChild(li);
  });
}
document.getElementById("clearHistoryBtn").onclick = async () => {
  window.ansearch.clearHistory();
  await refreshHistory();
};

async function refreshExtensions() {
  const list = await window.ansearch.listExtensions();
  const ul = document.getElementById("extensionsList");
  ul.innerHTML = "";
  list.forEach((x) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${escapeHtml(x.name)}</span><span class="rm">×</span>`;
    li.querySelector(".rm").onclick = (e) => {
      e.stopPropagation();
      window.ansearch.removeExtension(x.id);
      refreshExtensions();
    };
    ul.appendChild(li);
  });
}
document.getElementById("addExtensionBtn").onclick = async () => {
  const res = await window.ansearch.addExtension();
  if (res && res.ok) refreshExtensions();
  else if (res && !res.ok) alert("Не удалось загрузить расширение: " + res.error);
};

async function refreshSavedLogins() {
  const list = await window.ansearch.listCredentials();
  const ul = document.getElementById("savedLoginsList");
  ul.innerHTML = "";
  list.forEach((l) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${escapeHtml(l.origin)} — ${escapeHtml(l.username)}</span><span class="rm">×</span>`;
    li.querySelector(".rm").onclick = (e) => {
      e.stopPropagation();
      window.ansearch.deleteCredential(l.origin, l.username);
      refreshSavedLogins();
    };
    ul.appendChild(li);
  });
}

load();
window.ansearch.onSettingsUpdated(load);
