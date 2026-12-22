const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    title: 'Andarilho 3D',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  win.loadFile('index.html');
}

ipcMain.on('win:fullscreen', (_, flag) => {
  if (win && !win.isDestroyed()) win.setFullScreen(!!flag);
});

ipcMain.on('win:resize', (_, w, h) => {
  if (win && !win.isDestroyed() && !win.isFullScreen()) {
    win.setContentSize(Math.max(640, Math.round(w)), Math.max(360, Math.round(h)));
    win.center();
  }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
