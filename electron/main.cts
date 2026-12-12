import { app, BrowserWindow, ipcMain, shell } from 'electron';
import * as path from 'node:path';

const DEV_URL = 'http://127.0.0.1:5173';
const EXTERNAL_PROTOCOLS = /^(https?:|mailto:)/i;

ipcMain.handle('brx:open-external', async (_event, url: unknown): Promise<void> => {
  if (typeof url === 'string' && EXTERNAL_PROTOCOLS.test(url)) {
    await shell.openExternal(url);
  }
});

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 800,
    minHeight: 480,
    resizable: true,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0e0e10',
    title: 'BRX Editor',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  // Links that try to open a new window go to the system browser / mail app instead.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (EXTERNAL_PROTOCOLS.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (app.isPackaged) {
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  } else {
    void win.loadURL(DEV_URL);
  }
}

void app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
