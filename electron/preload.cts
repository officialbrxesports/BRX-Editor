import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('brx', {
  platform: 'electron',
  openExternal: (url: string): Promise<void> =>
    ipcRenderer.invoke('brx:open-external', url) as Promise<void>,
});
