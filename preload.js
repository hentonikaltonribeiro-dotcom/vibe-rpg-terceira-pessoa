const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('andarilhoApp', {
  setFullscreen: (flag) => ipcRenderer.send('win:fullscreen', !!flag),
  setResolution: (w, h) => ipcRenderer.send('win:resize', Number(w) || 1280, Number(h) || 720)
});
