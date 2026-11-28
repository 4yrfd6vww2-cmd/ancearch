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
}
applyTheme();
window.ansearch.onSettingsUpdated(applyTheme);
