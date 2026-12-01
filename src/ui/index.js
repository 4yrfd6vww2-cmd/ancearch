let activeTabId = null;
let currentTabs = [];
let currentLang = "ru";
function t(key) {
  return typeof ANSEARCH_I18N !== "undefined" && ANSEARCH_I18N[key] ? ANSEARCH_I18N[key][currentLang] : key;
}

function renderTabs({ tabs, activeTabId: active }) {
  currentTabs = tabs;
  activeTabId = active;
  const el = document.getElementById("tabs");
  el.innerHTML = "";
  tabs.forEach((t) => {
    const div = document.createElement("div");
    div.className = "tab" + (t.id === active ? " active" : "") + (t.isPrivate ? " private" : "");
    div.innerHTML = `<span class="title">${t.loading ? "... " : ""}${escapeHtml(t.title)}</span><span class="close">x</span>`;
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
};

document.getElementById("privateBtn").onclick = () => window.ansearch.createTab(null, true);

document.getElementById("menuBtn").onclick = () => window.ansearch.openSettings();
document.getElementById("aiBtn").onclick = () => window.ansearch.openAi();

const vpnBtn = document.getElementById("vpnBtn");
async function refreshVpnButton() {
  const status = await window.ansearch.getVpnStatus();
  vpnBtn.classList.toggle("active", !!status.enabled);
  vpnBtn.textContent = status.enabled ? "VPN (вкл)" : "VPN";
}
vpnBtn.onclick = async () => {
  const res = await window.ansearch.toggleVpn();
  if (!res.ok) {
    alert(res.error);
    return;
  }
  refreshVpnButton();
};
refreshVpnButton();

async function applyTheme() {
  const s = await window.ansearch.getSettings();
  currentLang = s.uiLanguage === "en" ? "en" : "ru";
  document.body.classList.toggle("dark", s.theme === "dark");
  // Set on <body>, not <html>: the body.dark stylesheet rule re-declares
  // --accent scoped to <body>, so an inline override has to live on the
  // same element to win over it.
  document.body.style.setProperty("--accent", s.accentColor || "");
  document.body.classList.remove("style-liquidGlass", "style-nothingUi");
  if (s.visualStyle === "liquidGlass" || s.visualStyle === "nothingUi") {
    document.body.classList.add("style-" + s.visualStyle);
  }
  if (typeof applyI18n === "function") applyI18n(s.uiLanguage);
  let styleEl = document.getElementById("customCssStyle");
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "customCssStyle";
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = s.customCss || "";
  renderDownloads();
}
applyTheme();
window.ansearch.onSettingsUpdated(applyTheme);

// ---- downloads panel: speed / percent / time-left ----
let downloadsState = [];
function fmtBytes(n) {
  const units = currentLang === "en" ? ["B", "KB", "MB", "GB"] : ["Б", "КБ", "МБ", "ГБ"];
  if (!n || n < 0) return `0 ${units[0]}`;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
function fmtTimeLeft(sec) {
  if (!isFinite(sec) || sec <= 0) return "";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
function renderDownloads() {
  const list = document.getElementById("downloadsList");
  const badge = document.getElementById("downloadsBadge");
  if (!list || !badge) return;
  const activeCount = downloadsState.filter((d) => d.state === "progressing").length;
  badge.textContent = String(activeCount);
  badge.classList.toggle("hidden", activeCount === 0);

  if (!downloadsState.length) {
    list.innerHTML = `<div class="downloadEmpty">${t("downloadsEmpty")}</div>`;
    return;
  }
  list.innerHTML = "";
  downloadsState.forEach((d) => {
    const pct = d.totalBytes > 0 ? Math.min(100, Math.round((d.receivedBytes / d.totalBytes) * 100)) : null;
    const remainingBytes = d.totalBytes > 0 ? d.totalBytes - d.receivedBytes : 0;
    const etaSec = d.speedBps > 0 ? remainingBytes / d.speedBps : NaN;
    let statusLine;
    if (d.state === "progressing") {
      statusLine =
        `${fmtBytes(d.speedBps)}/с`.replace("с", currentLang === "en" ? "s" : "с") +
        (pct !== null ? ` · ${pct}%` : "") +
        (isFinite(etaSec) ? ` · ${t("downloadsLeft")} ${fmtTimeLeft(etaSec)}` : "");
    } else if (d.state === "completed") {
      statusLine = t("downloadsDone");
    } else if (d.state === "cancelled") {
      statusLine = t("downloadsCancelled");
    } else {
      statusLine = t("downloadsInterrupted");
    }
    const row = document.createElement("div");
    row.className = "downloadRow";
    row.innerHTML = `
      <div class="downloadName" title="${escapeHtml(d.filename)}">${escapeHtml(d.filename)}</div>
      <div class="downloadBarTrack"><div class="downloadBarFill" style="width:${pct !== null ? pct : d.state === "completed" ? 100 : 0}%"></div></div>
      <div class="downloadStatus">${statusLine}</div>
    `;
    row.onclick = () => {
      if (d.state === "completed") window.ansearch.openDownloadFile(d.id);
    };
    row.oncontextmenu = (e) => {
      e.preventDefault();
      if (d.state === "completed") window.ansearch.openDownloadFolder(d.id);
    };
    list.appendChild(row);
  });
}
window.ansearch.onDownloadsUpdated((list) => {
  downloadsState = list;
  renderDownloads();
});
window.ansearch.listDownloads().then((list) => {
  downloadsState = list;
  renderDownloads();
});

const downloadsBtn = document.getElementById("downloadsBtn");
const downloadsPanel = document.getElementById("downloadsPanel");
downloadsBtn.onclick = (e) => {
  e.stopPropagation();
  downloadsPanel.classList.toggle("hidden");
};
document.addEventListener("click", (e) => {
  if (!downloadsPanel.classList.contains("hidden") && !downloadsPanel.contains(e.target) && e.target !== downloadsBtn) {
    downloadsPanel.classList.add("hidden");
  }
});
document.getElementById("clearDownloadsBtn").onclick = () => window.ansearch.clearDownloads();
