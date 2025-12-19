// electron/preload.ts
var import_electron = require("electron");
import_electron.contextBridge.exposeInMainWorld("electronAPI", {
  sendMessage: (channel, data) => {
    let validChannels = ["toMain"];
    if (validChannels.includes(channel)) {
      import_electron.ipcRenderer.send(channel, data);
    }
  },
  receiveMessage: (channel, func) => {
    let validChannels = ["fromMain"];
    if (validChannels.includes(channel)) {
      import_electron.ipcRenderer.on(channel, (event, ...args) => func(...args));
    }
  }
});
