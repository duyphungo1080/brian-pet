const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petAPI', {
  openMenu: () => ipcRenderer.send('pet:menu'),
  startDrag: () => ipcRenderer.send('pet:drag-start'),
  endDrag: () => ipcRenderer.send('pet:drag-end'),
  onInput: (callback) => {
    const listener = (_event, input) => callback(input);
    ipcRenderer.on('pet:input', listener);
    return () => ipcRenderer.removeListener('pet:input', listener);
  },
});
