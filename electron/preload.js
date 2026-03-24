const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  showNotification: (title, body) => ipcRenderer.invoke('show-notification', { title, body }),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  platform: process.platform,

  auth: {
    get: () => ipcRenderer.invoke('api:telegram:auth:get'),
    post: (data) => ipcRenderer.invoke('api:telegram:auth:post', data),
  },

  contacts: {
    get: (search) => ipcRenderer.invoke('api:telegram:contacts:get', search),
    post: (data) => ipcRenderer.invoke('api:telegram:contacts:post', data),
  },

  call: {
    get: () => ipcRenderer.invoke('api:telegram:call:get'),
    post: (data) => ipcRenderer.invoke('api:telegram:call:post', data),
  },

  history: {
    get: () => ipcRenderer.invoke('api:telegram:history:get'),
  },

  config: {
    get: () => ipcRenderer.invoke('api:config:get'),
    post: (data) => ipcRenderer.invoke('api:config:post', data),
  },
});