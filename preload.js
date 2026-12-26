const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('andarilhoApp', {
  setFullscreen: (flag) => ipcRenderer.send('win:fullscreen', !!flag),
  setResolution: (w, h) => ipcRenderer.send('win:resize', Number(w) || 1280, Number(h) || 720),
  getVersion: () => ipcRenderer.invoke('app:version'),
  checkForUpdates: () => ipcRenderer.send('updater:check'),
  installUpdate: () => ipcRenderer.send('updater:install'),
  onUpdateStatus: (callback) => {
    if (typeof callback !== 'function') return;
    ipcRenderer.on('updater:status', (_, payload) => callback(payload));
  }
});
