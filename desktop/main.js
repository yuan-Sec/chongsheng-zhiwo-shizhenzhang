const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: '临江履新',
    backgroundColor: '#101a16',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false
    }
  });
  win.loadFile(path.join(__dirname, 'index.html'));

  if (process.env.SMOKE === '1') {
    win.webContents.on('did-finish-load', async () => {
      try {
        await new Promise(r => setTimeout(r, 1800));
        const boot = await win.webContents.executeJavaScript(
          `(()=>({ hasG: typeof G !== 'undefined', title: document.title }))()`
        );
        const prior = await win.webContents.executeJavaScript(`localStorage.getItem('__smoke__')`);
        await win.webContents.executeJavaScript(`localStorage.setItem('__smoke__','1')`);
        const persisted = await win.webContents.executeJavaScript(`localStorage.getItem('__smoke__')`);
        const img = await win.webContents.capturePage();
        fs.writeFileSync(path.join(__dirname, '..', 'smoke-desktop.png'), img.toPNG());
        fs.writeFileSync(path.join(__dirname, '..', 'smoke-result.json'), JSON.stringify({ boot, prior, persisted }));
        app.exit(boot.hasG && persisted === '1' ? 0 : 2);
      } catch (e) {
        console.log('SMOKE_ERR=' + e.message);
        app.exit(3);
      }
    });
  }
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());