const chatEl = document.getElementById("chat");
const statusEl = document.getElementById("statusLine");
let pendingScreenshot = null;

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

  addMsg("system", "Думаю...");
  const thinkingNode = chatEl.lastChild;

  const result = await window.ansearch.aiSend(text, shotToSend);
  thinkingNode.remove();
  if (result.ok) {
    addMsg("ai", result.text);
  } else {
    addMsg("system", "Ошибка: " + result.error);
  }
}

document.getElementById("sendBtn").onclick = send;
document.getElementById("messageInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") send();
});

addMsg("system", "Привет! Спроси что-нибудь про браузер или нажми «+Скриншот», чтобы показать текущую вкладку.");
