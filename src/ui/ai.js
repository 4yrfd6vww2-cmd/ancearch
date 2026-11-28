const chatEl = document.getElementById("chat");
const statusEl = document.getElementById("statusLine");
let pendingScreenshot = null;
let currentLang = "ru";

function addMsg(role, text, imageDataUrl) {
  const div = document.createElement("div");
  div.className = "msg " + role;
  div.textContent = text;
  if (imageDataUrl) {
    const img = document.createElement("img");
    img.src = imageDataUrl;
    div.appendChild(img);
  }
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

// Reveals the AI's reply a few characters at a time instead of dumping it
// in all at once — purely cosmetic, makes the chat feel less static.
function typeMsg(text) {
  const div = document.createElement("div");
  div.className = "msg ai";
  chatEl.appendChild(div);
  const cursor = document.createElement("span");
  cursor.className = "typingCursor";

  let i = 0;
  const chunk = Math.max(1, Math.round(text.length / 120));
  const timer = setInterval(() => {
    i += chunk;
    div.textContent = text.slice(0, i);
    div.appendChild(cursor);
    chatEl.scrollTop = chatEl.scrollHeight;
    if (i >= text.length) {
      clearInterval(timer);
      cursor.remove();
    }
  }, 16);
}

document.getElementById("screenshotBtn").onclick = async () => {
  const shot = await window.ansearch.captureTabScreenshot();
  if (!shot) {
    addMsg("system", "Не удалось сделать скриншот.");
    return;
  }
  pendingScreenshot = shot;
  statusEl.textContent = "Скриншот прикреплён — он уйдёт вместе со следующим сообщением";
  statusEl.classList.remove("hidden");
};

async function send() {
  const input = document.getElementById("messageInput");
  const text = input.value.trim();
  if (!text && !pendingScreenshot) return;
  addMsg("user", text || "(скриншот)", pendingScreenshot);
  input.value = "";
  const shotToSend = pendingScreenshot;
  pendingScreenshot = null;
  statusEl.classList.add("hidden");

  const thinkingNode = addMsg("system", (typeof ANSEARCH_I18N !== "undefined" ? ANSEARCH_I18N.thinking[currentLang] : "Думаю..."));

  const result = await window.ansearch.aiSend(text, shotToSend);
  thinkingNode.remove();
  if (result.ok) {
    typeMsg(result.text);
  } else {
    addMsg("system", "Ошибка: " + result.error);
  }
}

document.getElementById("sendBtn").onclick = send;
document.getElementById("messageInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") send();
});

async function applyLookAndFeel() {
  const s = await window.ansearch.getSettings();
  document.body.classList.toggle("dark", s.theme === "dark");
  document.body.style.setProperty("--accent", s.accentColor || "");
  document.body.classList.remove("style-liquidGlass", "style-nothingUi");
  if (s.visualStyle === "liquidGlass" || s.visualStyle === "nothingUi") {
    document.body.classList.add("style-" + s.visualStyle);
  }
  currentLang = s.uiLanguage === "en" ? "en" : "ru";
  if (typeof applyI18n === "function") applyI18n(currentLang);
}

applyLookAndFeel().then(() => {
  addMsg("system", typeof ANSEARCH_I18N !== "undefined" ? ANSEARCH_I18N.aiGreeting[currentLang] : "Привет!");
});
window.ansearch.onSettingsUpdated(applyLookAndFeel);
