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
  aiBtn: { ru: "ИИ", en: "AI" },
  menuBtn: { ru: "Меню", en: "Menu" },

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
  fakeIpTitle: { ru: "Подмена IP (визуально)", en: "IP spoofing (cosmetic)" },
  fakeIpWarning: {
    ru: "Это НЕ работает как VPN — реальный трафик не идёт через другой IP, меняется только то, что показано здесь, для вида.",
    en: "This does NOT work like a VPN — real traffic isn't rerouted; it only changes what's displayed here, for show."
  },
  fakeIpCurrentLabel: { ru: "Текущий показываемый IP:", en: "Currently shown IP:" },
  fakeIpNone: { ru: "не задан", en: "not set" },
  fakeIpGenerate: { ru: "Создать виртуальный IP", en: "Create virtual IP" },
  fakeIpClear: { ru: "Убрать", en: "Clear" },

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
