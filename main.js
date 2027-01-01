const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch (_) {
  autoUpdater = null;
}

let win = null;

function sendUpdateStatus(payload) {
  if (win && !win.isDestroyed()) {
    win.webContents.send('updater:status', payload);
  }
}

function setupAutoUpdater() {
  if (!autoUpdater || !app.isPackaged) return;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({ state: 'checking', message: 'Verificando atualizações...' });
  });
  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({
      state: 'available',
      version: info?.version || '',
      message: `Nova versão ${info?.version || ''} encontrada! Baixando...`
    });
  });
  autoUpdater.on('update-not-available', () => {
    sendUpdateStatus({ state: 'up-to-date', message: `Você já está na versão mais recente (v${app.getVersion()}).` });
  });
  autoUpdater.on('download-progress', (p) => {
    const pct = Math.round(p?.percent || 0);
    sendUpdateStatus({
      state: 'progress',
      percent: pct,
      message: `Baixando atualização... ${pct}%`
    });
  });
  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({
      state: 'downloaded',
      version: info?.version || '',
      message: `Atualização ${info?.version || ''} pronta! Clique para reiniciar.`
    });
  });
  autoUpdater.on('error', (err) => {
    const detail = String(err?.message || err || '').slice(0, 90);
    sendUpdateStatus({
      state: 'error',
      message: `Erro ao atualizar: ${detail || 'sem resposta do GitHub Releases.'}`
    });
    console.warn('Erro no auto-updater:', err?.message || err);
  });

  // Checa automaticamente alguns segundos após abrir o jogo
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 4000);
}

function createWindow() {
  const fs = require('fs');
  const iconCandidates = [
    path.join(__dirname, 'assets', 'lobo-branco.ico'),
    path.join(__dirname, 'assets', 'lobo-branco.png'),
    path.join(__dirname, 'assets', 'lobo-branco.webp')
  ];
  const winIcon = iconCandidates.find(p => fs.existsSync(p));
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    title: 'Lobo Branco',
    icon: winIcon,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  win.loadFile('index.html');
  // Remove atalhos padrão do Electron (Ctrl+W fechava a janela ao rolar com Ctrl andando com W!)
  win.setMenu(null);
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && (input.control || input.meta)) {
      const k = (input.key || '').toLowerCase();
      if (['w', 'q', 'r', 'n', 't', 'f4'].includes(k)) {
        event.preventDefault();
      }
    }
  });
  win.webContents.once('did-finish-load', setupAutoUpdater);
}

ipcMain.on('win:fullscreen', (_, flag) => {
  if (win && !win.isDestroyed()) win.setFullScreen(!!flag);
});

ipcMain.on('win:resize', (_, w, h) => {
  if (!win || win.isDestroyed()) return;
  const applySize = () => {
    if (!win || win.isDestroyed()) return;
    const wa = require('electron').screen.getPrimaryDisplay().workAreaSize;
    const nw = Math.min(wa.width, Math.max(640, Math.round(w)));
    const nh = Math.min(wa.height, Math.max(360, Math.round(h)));
    win.setResizable(true);
    win.setContentSize(nw, nh, false);
    win.center();
  };
  if (win.isFullScreen()) {
    win.once('leave-full-screen', () => setTimeout(applySize, 40));
    win.setFullScreen(false);
  } else if (win.isMaximized()) {
    win.once('unmaximize', () => setTimeout(applySize, 40));
    win.unmaximize();
  } else {
    applySize();
  }
});

ipcMain.handle('app:version', () => app.getVersion());

ipcMain.on('updater:check', () => {
  if (!autoUpdater) {
    sendUpdateStatus({ state: 'dev', message: 'Instale electron-updater (npm install) para ativar atualizações.' });
    return;
  }
  if (!app.isPackaged) {
    sendUpdateStatus({ state: 'dev', message: `Modo desenvolvimento (v${app.getVersion()}). Atualizações funcionam no jogo instalado.` });
    return;
  }
  autoUpdater.checkForUpdates().catch((err) => {
    const detail = String(err?.message || err || '').slice(0, 90);
    sendUpdateStatus({ state: 'error', message: `Falha ao conectar ao GitHub Releases (${detail || 'erro desconhecido'}).` });
  });
});

ipcMain.on('updater:install', () => {
  if (autoUpdater && app.isPackaged) {
    // Instalação silenciosa (sem o assistente genérico do NSIS) e reinício automático
    autoUpdater.quitAndInstall(true, true);
  }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
