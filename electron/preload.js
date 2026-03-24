const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to renderer
contextBridge.exposeInMainWorld('electronAPI', {
  // Get app data path
  getAppPath: () => ipcRenderer.invoke('get-app-path'),

  // Show system notification
  showNotification: (title, body) => ipcRenderer.invoke('show-notification', { title, body }),

  // Open external URL
  openExternal: (url) => ipcRenderer.invoke('open-external', url),

  // Platform info
  platform: process.platform,
});
