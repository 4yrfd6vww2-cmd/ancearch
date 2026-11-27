function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function load() {
  const s = await window.ansearch.getSettings();
  document.body.classList.toggle("dark", s.theme === "dark");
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
  document.getElementById("aiProvider").value = s.aiProvider || "anthropic";
  document.getElementById("aiApiKey").value = s.aiApiKey || "";
  refreshBookmarks();
  refreshHistory();
  refreshExtensions();
}

document.getElementById("themeToggle").onchange = (e) => window.ansearch.setSetting("theme", e.target.checked ? "dark" : "light");
document.getElementById("adblockToggle").onchange = (e) => window.ansearch.setSetting("adblockEnabled", e.target.checked);
document.getElementById("gpuToggle").onchange = (e) => window.ansearch.setSetting("gpuEnabled", e.target.checked);
document.getElementById("forceDarkToggle").onchange = (e) => {
  window.ansearch.setSetting("forceDarkWebsites", e.target.checked);
  alert("Изменение вступит в силу после перезапуска ANsearch.");
};
document.getElementById("maxTabsInput").onchange = (e) => window.ansearch.setSetting("maxActiveTabs", parseInt(e.target.value, 10) || 6);

document.getElementById("saveHomepageBtn").onclick = () => {
  let url = document.getElementById("homepageInput").value.trim();
  if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
  window.ansearch.setSetting("homepage", url || "https://duckduckgo.com/");
  alert("Сохранено. Откроется на новых вкладках и при запуске.");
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
  alert("Сохранено. Включай/выключай кнопкой VPN в браузере.");
};

document.getElementById("saveProxyBtn").onclick = () => {
  window.ansearch.setSetting("proxy", {
    server: document.getElementById("proxyServer").value.trim(),
    type: document.getElementById("proxyType").value
  });
  alert("Сохранено. Включай/выключай кнопкой VPN в браузере.");
};

document.getElementById("saveAiBtn").onclick = () => {
  window.ansearch.setSetting("aiProvider", document.getElementById("aiProvider").value);
  window.ansearch.setSetting("aiApiKey", document.getElementById("aiApiKey").value.trim());
  alert("Сохранено.");
};

async function refreshBookmarks() {
  const list = await window.ansearch.listBookmarks();
  const ul = document.getElementById("bookmarksList");
  ul.innerHTML = "";
  list.forEach((b) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${escapeHtml(b.title)}</span>`;
    li.onclick = () => window.ansearch.go(b.url);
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
    li.onclick = () => window.ansearch.go(h.url);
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
    li.innerHTML = `<span>${escapeHtml(x.name)}</span><span class="rm">x</span>`;
    li.querySelector(".rm").onclick = () => {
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
