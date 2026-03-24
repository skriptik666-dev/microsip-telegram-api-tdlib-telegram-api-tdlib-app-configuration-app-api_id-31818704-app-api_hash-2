const { app, BrowserWindow, ipcMain, Menu, Tray, nativeImage, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const isDev = !app.isPackaged;

let mainWindow = null;
let tray = null;
let serverProcess = null;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

function startServer() {
  // Start Next.js server in the background
  const serverPath = path.join(__dirname, '..');
  
  if (isDev) {
    // In dev mode, Next.js is already running
    console.log('[Electron] Waiting for dev server...');
    return 'http://localhost:3000';
  } else {
    // In production, start the Next.js server
    console.log('[Electron] Starting production server...');
    
    // Check if we have the built app
    const serverJs = path.join(serverPath, '.next', 'server.js');
    
    if (fs.existsSync(serverJs)) {
      serverProcess = spawn('node', [serverJs], {
        cwd: serverPath,
        env: { ...process.env, PORT: '3456' },
        stdio: 'pipe'
      });
      
      serverProcess.stdout.on('data', (data) => {
        console.log('[Server]', data.toString());
      });
      
      serverProcess.stderr.on('data', (data) => {
        console.error('[Server Error]', data.toString());
      });
      
      // Wait for server to be ready
      setTimeout(() => {
        console.log('[Electron] Server should be ready');
      }, 3000);
      
      return 'http://localhost:3456';
    }
  }
  
  return null;
}

function createWindow() {
  const serverUrl = startServer();
  
  mainWindow = new BrowserWindow({
    width: 300,
    height: 580,
    minWidth: 280,
    minHeight: 400,
    resizable: true,
    frame: true,
    title: 'TeleVoice',
    backgroundColor: '#1a1a1a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, 'icon.png'),
  });

  // Load the app
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000').catch(e => {
      console.error('[Electron] Failed to load dev server:', e.message);
    });
  } else {
    if (serverUrl) {
      mainWindow.loadURL(serverUrl).catch(e => {
        console.error('[Electron] Failed to load server URL:', e.message);
        // Show error page
        mainWindow.loadURL('data:text/html,' + encodeURIComponent(`
          <html>
          <head><title>TeleVoice - Error</title></head>
          <body style="background:#1a1a1a;color:#ccc;font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <div style="text-align:center;max-width:250px">
              <h1>Ошибка запуска</h1>
              <p style="color:#f44336">${e.message}</p>
              <p style="color:#888;font-size:12px">Попробуйте запустить вручную: npm run dev</p>
            </div>
          </body>
          </html>
        `));
      });
    } else {
      // No server available
      mainWindow.loadURL('data:text/html,' + encodeURIComponent(`
        <html>
        <head><title>TeleVoice</title></head>
        <body style="background:#1a1a1a;color:#ccc;font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
          <div style="text-align:center;max-width:250px">
            <h1>TeleVoice</h1>
            <p>Для работы требуется сервер.</p>
            <p style="color:#888;font-size:12px">Запустите: npm run dev</p>
          </div>
        </body>
        </html>
      `));
    }
  }

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
    return false;
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  const iconPath = path.join(__dirname, 'icon.png');
  let trayIcon;

  if (fs.existsSync(iconPath)) {
    trayIcon = nativeImage.createFromPath(iconPath);
  } else {
    trayIcon = nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAbwAAAG8B8aLcQwAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAADRSURBVDiNpZMxDsIwDEV/TsMpOFhZOANH4ARcgImZlLMwsXIGJhYuQMICJDiAKIhDTkTCqUNoafv5/v79O0sC4AXcAQ+U1aB1gKQNYAEsgDVqBzgD78ArcANugCtwA66xG6C0sF4sgB6o/Q1wBS5AD9S+BgZJq8QSqIBaKoEbcAV2wBk4A3ug9jUwSNqq0wVugVqqwBW4AAfquAK9pK0mXYA9UEupBDag9jXQSVqr0wXYAKWUSmADat8AnaTtOl2ADVBKqQQ2oPYN0E7artMF2ACllEpgA2rfALWk7TpdgA1QSqkENqD2DfB/0R8U9wd5z5q0TAAAAABJRU5ErkJggg==');
  }

  tray = new Tray(trayIcon.isEmpty() ? nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAbwAAAG8B8aLcQwAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAADRSURBVDiNpZMxDsIwDEV/TsMpOFhZOANH4ARcgImZlLMwsXIGJhYuQMICJDiAKIhDTkTCqUNoafv5/v79O0sC4AXcAQ+U1aB1gKQNYAEsgDVqBzgD78ArcANugCtwA66xG6C0sF4sgB6o/Q1wBS5AD9S+BgZJq8QSqIBaKoEbcAV2wBk4A3ug9jUwSNqq0wVugVqqwBW4AAfquAK9pK0mXYA9UEupBDag9jXQSVqr0wXYAKWUSmADat8AnaTtOl2ADVBKqQQ2oPYN0E7artMF2ACllEpgA2rfALWk7TpdgA1QSqkENqD2DfB/0R8U9wd5z5q0TAAAAABJRU5ErkJggg==') : trayIcon);

  tray.setToolTip('TeleVoice - Telegram Softphone');

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Открыть TeleVoice', click: () => { mainWindow?.show(); mainWindow?.focus(); } },
    { type: 'separator' },
    { label: 'Выход', click: () => { app.isQuitting = true; app.quit(); } }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => { mainWindow?.show(); mainWindow?.focus(); });
}

function createMenu() {
  const template = [
    { label: 'Файл', submenu: [{ label: 'Выход', accelerator: 'CmdOrCtrl+Q', click: () => { app.isQuitting = true; app.quit(); } }] },
    { label: 'Вид', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] },
    { label: 'Справка', submenu: [{ label: 'О программе', click: () => { dialog.showMessageBox(mainWindow, { type: 'info', title: 'О программе TeleVoice', message: 'TeleVoice v1.0\nTelegram Softphone\nApp ID: 31818704' }); } }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  createMenu();
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

app.on('before-quit', () => {
  app.isQuitting = true;
  if (serverProcess) {
    serverProcess.kill();
  }
});

ipcMain.handle('get-app-path', () => app.getPath('userData'));
ipcMain.handle('show-notification', async (event, { title, body }) => {
  const { Notification } = require('electron');
  if (Notification.isSupported()) new Notification({ title, body }).show();
});
ipcMain.handle('open-external', async (event, url) => await shell.openExternal(url));
