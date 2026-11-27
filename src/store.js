const Store = require("electron-store");

const store = new Store({
  name: "ansearch-settings",
  defaults: {
    theme: "dark",
    adblockEnabled: true,
    maxActiveTabs: 6,
    gpuEnabled: true,
    homepage: "https://www.google.com",
    bookmarks: [],
    history: [],
    extensions: [] // list of absolute folder paths loaded as unpacked extensions
  }
});

module.exports = store;
