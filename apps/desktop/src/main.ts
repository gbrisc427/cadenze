import { app, BrowserWindow, nativeTheme } from 'electron';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { registerIpcHandlers } from './infrastructure/ipc/registerIpcHandlers';

let mainWindow: BrowserWindow | null = null;

function resolveProductionIndexHtml(): string {
  const packagedPath = path.join(process.resourcesPath, 'app.asar', 'web', 'index.html');
  if (app.isPackaged && existsSync(packagedPath)) {
    return packagedPath;
  }

  const monorepoPath = path.resolve(__dirname, '../../web/dist/cadenze-web/browser/index.html');
  return monorepoPath;
}

async function createMainWindow(): Promise<void> {
  const isMac = process.platform === 'darwin';
  const isWin = process.platform === 'win32';

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: isMac || isWin ? '#00000000' : '#161415',
    title: 'CADENZE',
    ...(isMac
      ? {
          vibrancy: 'under-window' as const,
          visualEffectState: 'active' as const,
          titleBarStyle: 'hiddenInset' as const,
          trafficLightPosition: { x: 16, y: 15 },
        }
      : isWin
        ? {
            backgroundMaterial: 'acrylic' as const,
            titleBarStyle: 'hidden' as const,
            titleBarOverlay: {
              color: '#00000000',
              symbolColor: '#EEE3E1',
              height: 44,
            },
          }
        : {
            titleBarStyle: 'hidden' as const,
          }),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const devUrl = process.env['CADENZE_DEV_URL'];
  if (devUrl) {
    await mainWindow.loadURL(devUrl);
    return;
  }

  await mainWindow.loadFile(resolveProductionIndexHtml());
}

app.whenReady().then(async () => {
  nativeTheme.themeSource = 'dark';
  registerIpcHandlers();
  await createMainWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
