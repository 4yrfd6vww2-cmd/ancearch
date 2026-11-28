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

// ---- cosmetic "fake IP" generator — explicitly NOT a real VPN/proxy ----
const FAKE_IP_POOL = [
  { country: "Нидерланды / Netherlands", flag: "🇳🇱", octet: 145 },
  { country: "Германия / Germany", flag: "🇩🇪", octet: 85 },
  { country: "США / USA", flag: "🇺🇸", octet: 104 },
  { country: "Франция / France", flag: "🇫🇷", octet: 51 },
  { country: "Финляндия / Finland", flag: "🇫🇮", octet: 91 },
  { country: "Япония / Japan", flag: "🇯🇵", octet: 133 }
];
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function generateFakeIp() {
  const c = FAKE_IP_POOL[randInt(0, FAKE_IP_POOL.length - 1)];
  return `${c.octet}.${randInt(0, 255)}.${randInt(0, 255)}.${randInt(1, 254)} ${c.flag} ${c.country}`;
}
document.getElementById("generateFakeIpBtn").onclick = () => {
  const value = generateFakeIp();
  window.ansearch.setSetting("fakeIp", value);
  document.getElementById("fakeIpValue").textContent = value;
};
document.getElementById("clearFakeIpBtn").onclick = () => {
  window.ansearch.setSetting("fakeIp", "");
  document.getElementById("fakeIpValue").textContent = t("fakeIpNone");
};

// ---- language ----
document.getElementById("languageSelect").onchange = (e) => {
  window.ansearch.setSetting("uiLanguage", e.target.value);
  currentLang = e.target.value;
  applyI18n(currentLang);
  document.getElementById("fakeIpValue").textContent =
    document.getElementById("fakeIpValue").textContent === "" ? t("fakeIpNone") : document.getElementById("fakeIpValue").textContent;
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
  document.getElementById("fakeIpValue").textContent = s.fakeIp || t("fakeIpNone");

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

load();
window.ansearch.onSettingsUpdated(load);
