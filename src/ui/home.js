const api = window.ansearch;
let currentLang = "ru";

const bgLayer = document.getElementById("bgLayer");
const shortcutsEl = document.getElementById("shortcuts");
const clockEl = document.getElementById("clock");
const clockTimeEl = document.getElementById("clockTime");
const clockDateEl = document.getElementById("clockDate");

let shortcuts = [];

function applySettings(s) {
  document.body.classList.toggle("dark", s.theme === "dark");
  document.body.style.setProperty("--accent", s.accentColor || "");
  document.body.classList.remove("style-liquidGlass", "style-nothingUi");
  if (s.visualStyle === "liquidGlass" || s.visualStyle === "nothingUi") {
    document.body.classList.add("style-" + s.visualStyle);
  }
  currentLang = s.uiLanguage === "en" ? "en" : "ru";
  if (typeof applyI18n === "function") applyI18n(currentLang);

  bgLayer.style.backgroundImage = s.homeBackground ? `url("${s.homeBackground}")` : "none";
  bgLayer.style.filter = `blur(${Number.isFinite(s.homeBlur) ? s.homeBlur : 24}px)`;

  clockEl.classList.toggle("hidden", s.homeShowClock === false);
  document.getElementById("clockToggle").checked = s.homeShowClock !== false;
  document.getElementById("blurRange").value = Number.isFinite(s.homeBlur) ? s.homeBlur : 24;

  shortcuts = Array.isArray(s.homeShortcuts) ? s.homeShortcuts : [];
  renderShortcuts();
}

function renderShortcuts() {
  shortcutsEl.innerHTML = "";
  shortcuts.forEach((sc, idx) => {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.innerHTML = `
      <div class="tileIcon">${(sc.title || "?").trim().slice(0, 1).toUpperCase()}</div>
      <div class="tileLabel">${escapeHtml(sc.title || sc.url)}</div>
      <button class="tileRemove" title="Удалить">×</button>
    `;
    tile.querySelector(".tileIcon").addEventListener("click", () => api.go(sc.url));
    tile.querySelector(".tileLabel").addEventListener("click", () => api.go(sc.url));
    tile.querySelector(".tileRemove").addEventListener("click", (e) => {
      e.stopPropagation();
      shortcuts.splice(idx, 1);
      api.setSetting("homeShortcuts", shortcuts);
      renderShortcuts();
    });
    shortcutsEl.appendChild(tile);
  });

  const addTile = document.createElement("div");
  addTile.className = "tile tileAdd";
  const addLabel = (typeof ANSEARCH_I18N !== "undefined" ? ANSEARCH_I18N.addTile[currentLang] : "Добавить");
  addTile.innerHTML = `<div class="tileIcon">+</div><div class="tileLabel">${addLabel}</div>`;
  addTile.addEventListener("click", () => openAddShortcutModal());
  shortcutsEl.appendChild(addTile);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function tickClock() {
  const now = new Date();
  const locale = currentLang === "en" ? "en-US" : "ru-RU";
  clockTimeEl.textContent = now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  clockDateEl.textContent = now.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
}
tickClock();
setInterval(tickClock, 1000 * 15);

// ---- search ----
document.getElementById("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const value = document.getElementById("searchInput").value.trim();
  if (value) api.go(value);
});

// ---- AI button ----
document.getElementById("aiFab").addEventListener("click", () => api.openAi());

// ---- edit panel ----
const editPanel = document.getElementById("editPanel");
document.getElementById("editBtn").addEventListener("click", () => {
  editPanel.classList.remove("hidden");
  document.body.classList.add("editingShortcuts");
});
document.getElementById("closeEditBtn").addEventListener("click", () => {
  editPanel.classList.add("hidden");
  document.body.classList.remove("editingShortcuts");
});

document.getElementById("pickBgBtn").addEventListener("click", async () => {
  const dataUrl = await api.chooseBackground();
  if (dataUrl) bgLayer.style.backgroundImage = `url("${dataUrl}")`;
});
document.getElementById("clearBgBtn").addEventListener("click", () => {
  api.clearBackground();
  bgLayer.style.backgroundImage = "none";
});

document.getElementById("blurRange").addEventListener("input", (e) => {
  const value = Number(e.target.value);
  bgLayer.style.filter = `blur(${value}px)`;
  api.setSetting("homeBlur", value);
});

document.getElementById("clockToggle").addEventListener("change", (e) => {
  clockEl.classList.toggle("hidden", !e.target.checked);
  api.setSetting("homeShowClock", e.target.checked);
});

// ---- add-shortcut modal ----
const addModal = document.getElementById("addShortcutModal");
function openAddShortcutModal() {
  document.getElementById("shortcutTitle").value = "";
  document.getElementById("shortcutUrl").value = "";
  addModal.classList.remove("hidden");
  document.getElementById("shortcutTitle").focus();
}
document.getElementById("shortcutCancelBtn").addEventListener("click", () => addModal.classList.add("hidden"));
document.getElementById("shortcutSaveBtn").addEventListener("click", () => {
  const title = document.getElementById("shortcutTitle").value.trim();
  let url = document.getElementById("shortcutUrl").value.trim();
  if (!title || !url) return;
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  shortcuts.push({ title, url });
  api.setSetting("homeShortcuts", shortcuts);
  renderShortcuts();
  addModal.classList.add("hidden");
});

// ---- load + live updates ----
async function load() {
  const s = await api.getSettings();
  applySettings(s);
}
load();
api.onSettingsUpdated(load);
