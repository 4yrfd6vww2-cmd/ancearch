// Shared RU/EN dictionary for every internal ANsearch page (chrome toolbar,
// home dashboard, settings, AI assistant). Not a full translation engine —
// just enough to make the interface language setting real. Elements opt in
// with data-i18n (textContent), data-i18n-placeholder or data-i18n-title.
const ANSEARCH_I18N = {
  // toolbar / chrome
  newTab: { ru: "Новая вкладка", en: "New tab" },
  back: { ru: "Назад", en: "Back" },
  forward: { ru: "Вперёд", en: "Forward" },
  reload: { ru: "Обновить", en: "Reload" },
  addressPlaceholder: { ru: "Введите адрес или запрос", en: "Enter address or search" },
  bookmarkBtn: { ru: "Закладка", en: "Bookmark" },
  privateBtn: { ru: "Приват", en: "Private" },
  vpnBtn: { ru: "VPN", en: "VPN" },
  downloadsBtn: { ru: "Загрузки", en: "Downloads" },
  aiBtn: { ru: "ИИ", en: "AI" },
  menuBtn: { ru: "Меню", en: "Menu" },

  // downloads panel
  downloadsTitle: { ru: "Загрузки", en: "Downloads" },
  downloadsClear: { ru: "Очистить", en: "Clear" },
  downloadsEmpty: { ru: "Пока ничего не загружено", en: "Nothing downloaded yet" },
  downloadsLeft: { ru: "осталось", en: "left" },
  downloadsDone: { ru: "Готово", en: "Done" },
  downloadsCancelled: { ru: "Отменено", en: "Cancelled" },
  downloadsInterrupted: { ru: "Прервано", en: "Interrupted" },

  // home dashboard
  brand: { ru: "AN search", en: "AN search" },
  searchPlaceholder: { ru: "Поиск или адрес сайта", en: "Search or enter address" },
  searchSubmit: { ru: "Найти", en: "Go" },
  editHome: { ru: "Настроить", en: "Customize" },
  editHomeTitle: { ru: "Настроить главный экран", en: "Customize home screen" },
  bgLabel: { ru: "Фон", en: "Background" },
  pickBg: { ru: "Выбрать фото", en: "Choose photo" },
  clearBg: { ru: "Убрать фон", en: "Remove background" },
  blurLabel: { ru: "Размытие фона", en: "Background blur" },
  clockLabel: { ru: "Часы", en: "Clock" },
  shortcutsLabel: { ru: "Ссылки", en: "Shortcuts" },
  shortcutsHint: { ru: "Нажмите × на плитке, чтобы удалить", en: "Click × on a tile to remove it" },
  doneBtn: { ru: "Готово", en: "Done" },
  addShortcutTitle: { ru: "Новая ссылка", en: "New shortcut" },
  shortcutTitlePh: { ru: "Название", en: "Name" },
  shortcutUrlPh: { ru: "Адрес сайта", en: "Website address" },
  cancelBtn: { ru: "Отмена", en: "Cancel" },
  addBtn: { ru: "Добавить", en: "Add" },
  addTile: { ru: "Добавить", en: "Add" },
  aiFabTitle: { ru: "Открыть чат с ИИ", en: "Open AI chat" },

  // settings nav
  settingsTitle: { ru: "Настройки ANsearch", en: "ANsearch Settings" },
  tabGeneral: { ru: "Общие", en: "General" },
  tabAppearance: { ru: "Внешний вид", en: "Appearance" },
  tabPerformance: { ru: "Производительность", en: "Performance" },
  tabAi: { ru: "ИИ-помощник", en: "AI assistant" },
  tabVpn: { ru: "VPN и прокси", en: "VPN & proxy" },
  tabPrivacy: { ru: "Приватность и анонимность", en: "Privacy & anonymity" },
  tabExtensions: { ru: "Расширения", en: "Extensions" },
  tabBookmarksHistory: { ru: "Закладки и история", en: "Bookmarks & history" },

  // general
  homepageLabel: { ru: "Домашняя страница / поисковик", en: "Homepage / search engine" },
  saveBtn: { ru: "Сохранить", en: "Save" },
  languageLabel: { ru: "Язык интерфейса", en: "Interface language" },

  // appearance
  themeToggle: { ru: "Тёмная тема", en: "Dark theme" },
  forceDarkToggle: { ru: "Тёмная тема для самих сайтов (нужен перезапуск)", en: "Force dark mode on websites (needs restart)" },
  accentLabel: { ru: "Цвет акцента", en: "Accent color" },
  resetBtn: { ru: "Сбросить", en: "Reset" },
  customCssLabel: { ru: "Свой CSS", en: "Custom CSS" },
  applyBtn: { ru: "Применить", en: "Apply" },
  styleLabel: { ru: "Оформление", en: "Visual style" },
  styleMinimal: { ru: "Минимализм", en: "Minimal" },
  styleLiquidGlass: { ru: "Liquid Glass", en: "Liquid Glass" },
  styleNothingUi: { ru: "Nothing UI", en: "Nothing UI" },
  appearanceHint: {
    ru: "Цвет акцента, CSS и оформление применяются сразу, без перезапуска.",
    en: "Accent color, CSS and visual style apply immediately, no restart needed."
  },

  // performance
  adblockToggle: { ru: "Блокировщик рекламы", en: "Ad blocker" },
  gpuToggle: { ru: "Аппаратное ускорение (GPU)", en: "Hardware acceleration (GPU)" },
  maxTabsLabel: { ru: "Макс. активных вкладок", en: "Max active tabs" },
  maxTabsHint: {
    ru: "Остальные вкладки «замораживаются», чтобы не занимать память — важно при 2 ГБ ОЗУ.",
    en: "Other tabs get frozen to save memory — important with only 2 GB RAM."
  },

  // AI
  aiHint: {
    ru: "Нужен API-ключ, чтобы кнопка «ИИ» заработала. Groq — бесплатный, без карты и телефона (console.groq.com/keys).",
    en: "An API key is required for the AI button to work. Groq is free, no card or phone needed (console.groq.com/keys)."
  },
  providerLabel: { ru: "Провайдер", en: "Provider" },
  apiKeyLabel: { ru: "API-ключ", en: "API key" },

  // VPN
  vlessHint: {
    ru: "Вставь свою VLESS-ссылку (vless://...) — кнопка VPN в браузере сама поднимет и выключит подключение.",
    en: "Paste your VLESS link (vless://...) — the VPN button will connect/disconnect automatically."
  },
  vlessLabel: { ru: "VLESS-ссылка", en: "VLESS link" },
  proxyHint: { ru: "Или обычный прокси (если не VLESS):", en: "Or a plain proxy (if not VLESS):" },
  proxyServerLabel: { ru: "Адрес сервера", en: "Server address" },
  proxyTypeLabel: { ru: "Тип", en: "Type" },
  fakeIpTitle: { ru: "Бесплатный VPN (автоподбор сервера)", en: "Free VPN (auto server pick)" },
  fakeIpWarning: {
    ru: "Реально меняет IP — подключает через случайный публичный бесплатный VLESS-сервер из открытого списка. Такие серверы неофициальные: могут быть медленными/нестабильными, доверять им на 100% не стоит.",
    en: "Actually changes your IP — connects through a random public free VLESS server from an open list. These are unofficial third-party servers: can be slow/unstable, don't fully trust them."
  },
  fakeIpCurrentLabel: { ru: "Текущий внешний IP:", en: "Current external IP:" },
  fakeIpNone: { ru: "не подключено", en: "not connected" },
  fakeIpGenerate: { ru: "Подключиться к бесплатному серверу", en: "Connect to a free server" },
  fakeIpClear: { ru: "Отключить", en: "Disconnect" },
  fakeIpConnecting: { ru: "Подключение…", en: "Connecting…" },

  // privacy / Tor
  torHint: {
    ru: "Tor прячет твой IP, пропуская трафик через 3 случайных сервера по всему миру. Это медленнее обычного интернета и VPN, зато сильнее скрывает, кто ты и откуда.",
    en: "Tor hides your IP by routing traffic through 3 random relays worldwide. It's slower than plain internet or a VPN, but hides who and where you are much better."
  },
  torVpnWarning: {
    ru: "Tor и VPN/прокси нельзя включить одновременно — включение одного выключает другое.",
    en: "Tor and VPN/proxy can't be on at the same time — turning one on turns the other off."
  },
  torStatusLabel: { ru: "Статус:", en: "Status:" },
  torStatusOff: { ru: "Отключено", en: "Off" },
  torStatusConnecting: { ru: "Подключение (может занять до минуты)…", en: "Connecting (can take up to a minute)…" },
  torStatusOn: { ru: "Подключено", en: "Connected" },
  torToggleOn: { ru: "Включить Tor", en: "Turn on Tor" },
  torToggleOff: { ru: "Выключить Tor", en: "Turn off Tor" },

  privacyExtrasTitle: { ru: "Дополнительно", en: "Additional" },
  webrtcProtectionToggle: { ru: "Блокировать утечку IP через WebRTC", en: "Block IP leaks via WebRTC" },
  referrerPolicyToggle: {
    ru: "Строгая политика Referrer (не показывать сайтам, с какой страницы ты пришёл)",
    en: "Strict Referrer policy (don't tell sites which page you came from)"
  },
  spoofUaToggle: { ru: "Скрывать реальный User-Agent браузера", en: "Hide the browser's real User-Agent" },
  clearOnExitToggle: {
    ru: "Очищать cookies, кэш и историю при закрытии браузера",
    en: "Clear cookies, cache and history when the browser closes"
  },
  privacyExtrasHint: {
    ru: "Каждый пункт можно включать и выключать отдельно — если что-то из этого мешает конкретному сайту, просто выключи его.",
    en: "Each one can be switched on/off independently — if any of this breaks a specific site, just turn it off."
  },

  rememberLoginsTitle: { ru: "Запоминание данных для входа", en: "Remembering login info" },
  rememberLoginsToggle: {
    ru: "Запоминать логин и пароль при входе на сайты",
    en: "Remember username and password when logging in to sites"
  },
  rememberLoginsHint: {
    ru: "Если на одном сайте сохранено несколько аккаунтов, при входе появится выбор — какой использовать. Пароли хранятся в зашифрованном виде.",
    en: "If several accounts are saved for one site, a picker shows up when logging in. Passwords are stored encrypted."
  },

  // extensions / bookmarks / history
  addExtensionBtn: { ru: "Добавить расширение (папка)", en: "Add extension (folder)" },
  bookmarksLabel: { ru: "Закладки", en: "Bookmarks" },
  historyLabel: { ru: "История", en: "History" },
  clearHistoryBtn: { ru: "Очистить историю", en: "Clear history" },

  // AI chat page
  aiGreeting: {
    ru: "Привет! Спроси что-нибудь про браузер или нажми «+Скриншот», чтобы показать текущую вкладку.",
    en: "Hi! Ask me anything about the browser, or hit “+Screenshot” to show the current tab."
  },
  screenshotBtn: { ru: "+Скриншот", en: "+Screenshot" },
  messagePlaceholder: { ru: "Спроси что-нибудь или опиши проблему...", en: "Ask something or describe the problem..." },
  sendBtn: { ru: "Отправить", en: "Send" },
  thinking: { ru: "Думаю...", en: "Thinking..." }
};

function applyI18n(lang) {
  const l = lang === "en" ? "en" : "ru";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const entry = ANSEARCH_I18N[el.getAttribute("data-i18n")];
    if (entry) el.textContent = entry[l];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const entry = ANSEARCH_I18N[el.getAttribute("data-i18n-placeholder")];
    if (entry) el.placeholder = entry[l];
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const entry = ANSEARCH_I18N[el.getAttribute("data-i18n-title")];
    if (entry) el.title = entry[l];
  });
  document.documentElement.lang = l;
}
