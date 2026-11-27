let activeTabId = null;
let currentTabs = [];

function renderTabs({ tabs, activeTabId: active }) {
  currentTabs = tabs;
  activeTabId = active;
  const el = document.getElementById("tabs");
  el.innerHTML = "";
  tabs.forEach((t) => {
    const div = document.createElement("div");
    div.className = "tab" + (t.id === active ? " active" : "") + (t.isPrivate ? " private" : "");
    div.innerHTML = `<span class="title">${t.loading ? "⏳ " : ""}${escapeHtml(t.title)}</span><span class="close">✕</span>`;
    div.querySelector(".title").onclick = () => window.ansearch.activateTab(t.id);
    div.querySelector(".close").onclick = (e) => {
      e.stopPropagation();
      window.ansearch.closeTab(t.id);
    };
    el.appendChild(div);
  });
  const activeTab = tabs.find((t) => t.id === active);
  if (activeTab && document.activeElement !== document.getElementById("address")) {
    document.getElementById("address").value = activeTab.url || "";
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

window.ansearch.onTabsUpdated(renderTabs);

document.getElementById("newTabBtn").onclick = () => window.ansearch.createTab();
document.getElementById("min").onclick = () => window.ansearch.minimize();
document.getElementById("max").onclick = () => window.ansearch.maximize();
document.getElementById("close").onclick = () => window.ansearch.close();

document.getElementById("back").onclick = () => window.ansearch.back();
document.getElementById("forward").onclick = () => window.ansearch.forward();
document.getElementById("reload").onclick = () => window.ansearch.reload();

const addressEl = document.getElementById("address");
addressEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") window.ansearch.go(addressEl.value);
});

document.getElementById("bookmarkBtn").onclick = async () => {
  const t = currentTabs.find((x) => x.id === activeTabId);
  if (t) await window.ansearch.addBookmark(t.url, t.title);
  refreshBookmarks();
};

document.getElementById("privateBtn").onclick = () => window.ansearch.createTab(null, true);

const menuPanel = document.getElementById("menuPanel");
document.getElementById("menuBtn").onclick = async () => {
  menuPanel.classList.toggle("hidden");
  if (!menuPanel.classList.contains("hidden")) {
    await refreshSettings();
    await refreshBookmarks();
    await refreshHistory();
    await refreshExtensions();
  }
};

async function refreshSettings() {
  const s = await window.ansearch.getSettings();
  document.body.classList.toggle("dark", s.theme === "dark");
  document.getElementById("themeToggle").checked = s.theme === "dark";
  document.getElementById("adblockToggle").checked = !!s.adblockEnabled;
  document.getElementById("gpuToggle").checked = s.gpuEnabled !== false;
  document.getElementById("maxTabsInput").value = s.maxActiveTabs || 6;
}

document.getElementById("themeToggle").onchange = (e) => {
  window.ansearch.setSetting("theme", e.target.checked ? "dark" : "light");
  document.body.classList.toggle("dark", e.target.checked);
};
document.getElementById("adblockToggle").onchange = (e) => window.ansearch.setSetting("adblockEnabled", e.target.checked);
document.getElementById("gpuToggle").onchange = (e) => window.ansearch.setSetting("gpuEnabled", e.target.checked);
document.getElementById("maxTabsInput").onchange = (e) => window.ansearch.setSetting("maxActiveTabs", parseInt(e.target.value, 10) || 6);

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
    li.innerHTML = `<span>${escapeHtml(x.name)}</span><span class="rm">✕</span>`;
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

// initial theme application
refreshSettings();
