const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');

const assetsDir = path.join(__dirname, '..', 'assets');
const webpPath = path.join(assetsDir, 'lobo-branco.webp');
const pngPath = path.join(assetsDir, 'lobo-branco.png');
const icoPath = path.join(assetsDir, 'lobo-branco.ico');

function makeIcoFromPng(pngBuf, size) {
  const hdr = Buffer.alloc(22);
  hdr.writeUInt16LE(0, 0);
  hdr.writeUInt16LE(1, 2);
  hdr.writeUInt16LE(1, 4);
  hdr.writeUInt8(size >= 256 ? 0 : size, 6);
  hdr.writeUInt8(size >= 256 ? 0 : size, 7);
  hdr.writeUInt8(0, 8);
  hdr.writeUInt8(0, 9);
  hdr.writeUInt16LE(1, 10);
  hdr.writeUInt16LE(32, 12);
  hdr.writeUInt32LE(pngBuf.length, 14);
  hdr.writeUInt32LE(22, 18);
  return Buffer.concat([hdr, pngBuf]);
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  const webp = fs.readFileSync(webpPath).toString('base64');
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<img id="i" src="data:image/webp;base64,${webp}">`));
  const png256 = await win.webContents.executeJavaScript(`
    new Promise((resolve) => {
      const img = document.getElementById('i');
      const run = () => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        const s = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - s) / 2;
        const sy = (img.naturalHeight - s) / 2;
        ctx.drawImage(img, sx, sy, s, s, 0, 0, 256, 256);
        resolve(c.toDataURL('image/png').split(',')[1]);
      };
      if (img.complete) run(); else img.onload = run;
    })
  `);
  const pngBuf = Buffer.from(png256, 'base64');
  fs.writeFileSync(pngPath, pngBuf);
  fs.writeFileSync(icoPath, makeIcoFromPng(pngBuf, 256));
  console.log('ICONE_OK:', pngPath, icoPath);
  app.quit();
}).catch(err => {
  console.error(err);
  process.exit(1);
});
