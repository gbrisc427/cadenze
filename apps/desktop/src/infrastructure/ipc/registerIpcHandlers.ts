import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import {
  IPC_CHANNELS,
  UserConfigUpdateSchema,
  VaultCreateRequestSchema,
  VaultPathRequestSchema,
} from '@cadenze/shared';
import { getAppHealth } from '../../application/use-cases/getAppHealth';
import { getUserConfig } from '../../application/use-cases/user/getUserConfig';
import { updateUserConfig } from '../../application/use-cases/user/updateUserConfig';
import { createVault } from '../../application/use-cases/vault/createVault';
import { getVaultStatus } from '../../application/use-cases/vault/getVaultStatus';
import { openVault } from '../../application/use-cases/vault/openVault';
import { relocateVault } from '../../application/use-cases/vault/relocateVault';
import { AppStateFsAdapter } from '../fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from '../fs-adapters/configFsAdapter';
import { OnboardingSeedFsAdapter } from '../fs-adapters/onboardingSeedFsAdapter';
import { VaultFsAdapter } from '../fs-adapters/vaultFsAdapter';

/**
 * Registra los handlers IPC del proceso Main validando contratos con @cadenze/shared.
 */
export function registerIpcHandlers(): void {
  const appStatePort = new AppStateFsAdapter(app.getPath('userData'));
  const vaultPort = new VaultFsAdapter(async () => {
    const options: Electron.OpenDialogOptions = {
      properties: ['openDirectory', 'createDirectory'],
    };
    const focusedWindow = BrowserWindow.getFocusedWindow();
    const result = focusedWindow
      ? await dialog.showOpenDialog(focusedWindow, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0] ?? null;
  });
  const configPort = new ConfigFsAdapter();
  const onboardingSeedPort = new OnboardingSeedFsAdapter();

  const channelsToReset = [
    IPC_CHANNELS.APP_PING,
    IPC_CHANNELS.VAULT_STATUS,
    IPC_CHANNELS.VAULT_SELECT,
    IPC_CHANNELS.VAULT_CREATE,
    IPC_CHANNELS.VAULT_OPEN,
    IPC_CHANNELS.VAULT_RELOCATE,
    IPC_CHANNELS.CONFIG_GET,
    IPC_CHANNELS.CONFIG_UPDATE,
  ];
  for (const channel of channelsToReset) {
    ipcMain.removeHandler(channel);
  }

  ipcMain.handle(IPC_CHANNELS.APP_PING, async () => {
    return getAppHealth({
      appVersion: app.getVersion(),
      platform: process.platform,
      electronVersion: process.versions.electron ?? 'unknown',
      nodeVersion: process.versions.node,
    });
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_STATUS, async () => {
    return getVaultStatus(appStatePort, vaultPort);
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_SELECT, async () => {
    return vaultPort.selectVaultDirectory();
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_CREATE, async (_event, rawPayload) => {
    const payload = VaultCreateRequestSchema.parse(rawPayload);
    return createVault(payload, {
      appStatePort,
      vaultPort,
      configPort,
      onboardingSeedPort,
    });
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_OPEN, async (_event, rawPayload) => {
    const payload = VaultPathRequestSchema.parse(rawPayload);
    return openVault(payload, {
      appStatePort,
      vaultPort,
      configPort,
      onboardingSeedPort,
    });
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_RELOCATE, async (_event, rawPayload) => {
    const payload = VaultPathRequestSchema.parse(rawPayload);
    return relocateVault(payload, {
      appStatePort,
      vaultPort,
      configPort,
      onboardingSeedPort,
    });
  });

  ipcMain.handle(IPC_CHANNELS.CONFIG_GET, async () => {
    return getUserConfig(appStatePort, configPort);
  });

  ipcMain.handle(IPC_CHANNELS.CONFIG_UPDATE, async (_event, rawPayload) => {
    const payload = UserConfigUpdateSchema.parse(rawPayload);
    return updateUserConfig(payload, appStatePort, configPort);
  });
}
