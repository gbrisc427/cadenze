import { app, ipcMain } from 'electron';
import { IPC_CHANNELS } from '@cadenze/shared';
import { getAppHealth } from '../../application/use-cases/getAppHealth';

/**
 * Registra los handlers IPC del proceso Main validando contratos con @cadenze/shared.
 */
export function registerIpcHandlers(): void {
  ipcMain.removeHandler(IPC_CHANNELS.APP_PING);

  ipcMain.handle(IPC_CHANNELS.APP_PING, async () => {
    return getAppHealth({
      appVersion: app.getVersion(),
      platform: process.platform,
      electronVersion: process.versions.electron ?? 'unknown',
      nodeVersion: process.versions.node,
    });
  });
}
