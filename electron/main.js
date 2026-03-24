const { app, BrowserWindow, ipcMain, Menu, Tray, nativeImage, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = !app.isPackaged;

let mainWindow = null;
let tray = null;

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

function getAppDataPath() {
  const isWindows = process.platform === 'win32';
  if (isWindows) {
    return path.join(process.env.APPDATA || process.env.TEMP || '', 'TeleVoice');
  }
  return '/tmp/televoice';
}

const appDataPath = getAppDataPath();
const dbDir = path.join(appDataPath, 'db');
const filesDir = path.join(appDataPath, 'files');
const recordingsDir = path.join(appDataPath, 'recordings');

[appDataPath, dbDir, filesDir, recordingsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const configPath = path.join(appDataPath, 'config.json');
if (!fs.existsSync(configPath)) {
  fs.writeFileSync(configPath, JSON.stringify({
    apiId: 31818704,
    apiHash: '2e12474990ebaa58d90323e14a403c8f',
    language: 'ru',
    theme: 'dark',
    autoAnswer: false,
    recordCalls: true,
    notifications: true
  }, null, 2));
}

let authState = {
  isAuthenticated: false,
  userId: null,
  firstName: '',
  lastName: '',
  phoneNumber: '',
  authState: 'waitPhoneNumber'
};

const contacts = [
  { id: 1, firstName: 'Иван', lastName: 'Иванов', phone: '+79000000001', displayName: 'Иван Иванов' },
  { id: 2, firstName: 'Пётр', lastName: 'Петров', phone: '+79000000002', displayName: 'Пётр Петров' },
  { id: 3, firstName: 'Анна', lastName: 'Смирнова', phone: '+79000000003', displayName: 'Анна Смирнова' },
  { id: 4, firstName: 'Елена', lastName: 'Козлова', phone: '+79000000004', displayName: 'Елена Козлова' },
  { id: 5, firstName: 'Сергей', lastName: 'Смирнов', phone: '+79000000005', displayName: 'Сергей Смирнов' }
];

const history = [
  { id: 1, userId: 1, name: 'Иван Иванов', direction: 'outgoing', time: Date.now() - 3600000, duration: 125, icon: '📵' },
  { id: 2, userId: 2, name: 'Пётр Петров', direction: 'incoming', time: Date.now() - 10800000, duration: 45, icon: '📲' },
  { id: 3, userId: 1, name: 'Иван Иванов', direction: 'missed', time: Date.now() - 86400000, duration: 0, icon: '📴' }
];

let activeCalls = [];

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 320,
    height: 600,
    minWidth: 280,
    minHeight: 500,
    resizable: true,
    frame: true,
    title: 'TeleVoice v1.0.1',
    backgroundColor: '#0f0f14',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, 'icon.png'),
    show: false
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../.next/server/app/index.html'));
  }

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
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

  tray.setToolTip('TeleVoice - Telegram VoIP');

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Открыть', click: () => { mainWindow?.show(); mainWindow?.focus(); } },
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
    { label: 'Справка', submenu: [{ label: 'О программе', click: () => { dialog.showMessageBox(mainWindow, { type: 'info', title: 'О программе TeleVoice', message: 'TeleVoice v1.0.1\nTelegram VoIP Softphone\n\nAPI ID: 31818704' }); } }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle('api:telegram:auth:get', () => {
  if (authState.isAuthenticated) {
    return {
      success: true,
      data: {
        isAuthenticated: true,
        authState: 'ready',
        userId: authState.userId,
        firstName: authState.firstName,
        lastName: authState.lastName,
        phoneNumber: authState.phoneNumber,
        displayName: `${authState.firstName} ${authState.lastName}`.trim()
      }
    };
  }
  return {
    success: true,
    data: { isAuthenticated: false, authState: authState.authState }
  };
});

ipcMain.handle('api:telegram:auth:post', async (event, data) => {
  if (data.action === 'logout') {
    authState = {
      isAuthenticated: false,
      userId: null,
      firstName: '',
      lastName: '',
      phoneNumber: '',
      authState: 'waitPhoneNumber'
    };
    return { success: true };
  }

  if (data.phone) {
    authState.authState = 'waitCode';
    return { success: true, data: { needCode: true } };
  } else if (data.code) {
    authState.isAuthenticated = true;
    authState.authState = 'ready';
    authState.userId = 123456789;
    authState.firstName = 'Demo';
    authState.lastName = 'User';
    authState.phoneNumber = '+79999999999';
    return { success: true };
  } else if (data.password) {
    authState.isAuthenticated = true;
    authState.authState = 'ready';
    return { success: true };
  }

  return { success: false, error: 'Invalid request' };
});

ipcMain.handle('api:telegram:contacts:get', async (event, search) => {
  let result = contacts;
  if (search) {
    result = contacts.filter(c =>
      c.displayName.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
    );
  }
  return { success: true, data: result };
});

ipcMain.handle('api:telegram:contacts:post', async (event, data) => {
  return { success: true, data: { id: 999, displayName: 'New Contact' } };
});

ipcMain.handle('api:telegram:call:get', async () => {
  return { success: true, data: activeCalls };
});

ipcMain.handle('api:telegram:call:post', async (event, data) => {
  if (data.action === 'dial') {
    const callId = Math.floor(Math.random() * 10000);
    activeCalls.push({
      callId,
      userId: data.userId,
      direction: 'outgoing',
      state: 'callStateReady',
      startedAt: Date.now(),
      userName: data.userName
    });
    return { success: true, data: { callId } };
  } else if (data.action === 'hangup') {
    activeCalls = activeCalls.filter(c => c.callId !== data.callId);
    return { success: true };
  } else if (data.action === 'accept') {
    const call = activeCalls.find(c => c.callId === data.callId);
    if (call) call.state = 'callStateReady';
    return { success: true };
  }
  return { success: false, error: 'Unknown action' };
});

ipcMain.handle('api:telegram:history:get', () => {
  return { success: true, data: history };
});

ipcMain.handle('api:config:get', () => {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  return { success: true, data: config };
});

ipcMain.handle('api:config:post', async (event, data) => {
  fs.writeFileSync(configPath, JSON.stringify(data, null, 2));
  return { success: true };
});

app.whenReady().then(() => {
  createWindow();
  createTray();
  createMenu();
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

app.on('before-quit', () => {
  app.isQuitting = true;
});

ipcMain.handle('get-app-path', () => app.getPath('userData'));
ipcMain.handle('show-notification', async (event, { title, body }) => {
  const { Notification } = require('electron');
  if (Notification.isSupported()) new Notification({ title, body }).show();
});
ipcMain.handle('open-external', async (event, url) => await shell.openExternal(url));