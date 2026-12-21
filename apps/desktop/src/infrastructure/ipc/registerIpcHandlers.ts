import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import {
  DateKeySchema,
  IPC_CHANNELS,
  JournalAddSectionRequestSchema,
  JournalDeleteSectionRequestSchema,
  JournalExportMdRequestSchema,
  JournalExportZipRequestSchema,
  JournalSaveRequestSchema,
  JournalSearchRequestSchema,
  UserConfigUpdateSchema,
  VaultCreateRequestSchema,
  VaultPathRequestSchema,
} from '@cadenze/shared';
import { getAppHealth } from '../../application/use-cases/getAppHealth';
import { addJournalSection } from '../../application/use-cases/journal/addJournalSection';
import { deleteJournalSection } from '../../application/use-cases/journal/deleteJournalSection';
import { exportJournalMd } from '../../application/use-cases/journal/exportJournalMd';
import { exportJournalZip } from '../../application/use-cases/journal/exportJournalZip';
import { getJournalDay } from '../../application/use-cases/journal/getJournalDay';
import { listJournalDates } from '../../application/use-cases/journal/listJournalDates';
import { listReferenceables } from '../../application/use-cases/journal/listReferenceables';
import { saveJournalDay } from '../../application/use-cases/journal/saveJournalDay';
import { searchJournal } from '../../application/use-cases/journal/searchJournal';
import { getUserConfig } from '../../application/use-cases/user/getUserConfig';
import { updateUserConfig } from '../../application/use-cases/user/updateUserConfig';
import { createVault } from '../../application/use-cases/vault/createVault';
import { getVaultStatus } from '../../application/use-cases/vault/getVaultStatus';
import { openVault } from '../../application/use-cases/vault/openVault';
import { relocateVault } from '../../application/use-cases/vault/relocateVault';
import { AppStateFsAdapter } from '../fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from '../fs-adapters/configFsAdapter';
import { FileExportFsAdapter } from '../fs-adapters/fileExportFsAdapter';
import { JournalFsAdapter } from '../fs-adapters/journalFsAdapter';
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
  const journalStorage = new JournalFsAdapter();
  const exportDialog = new FileExportFsAdapter();

  const channelsToReset = [
    IPC_CHANNELS.APP_PING,
    IPC_CHANNELS.VAULT_STATUS,
    IPC_CHANNELS.VAULT_SELECT,
    IPC_CHANNELS.VAULT_CREATE,
    IPC_CHANNELS.VAULT_OPEN,
    IPC_CHANNELS.VAULT_RELOCATE,
    IPC_CHANNELS.CONFIG_GET,
    IPC_CHANNELS.CONFIG_UPDATE,
    IPC_CHANNELS.JOURNAL_GET_DAY,
    IPC_CHANNELS.JOURNAL_SAVE_DAY,
    IPC_CHANNELS.JOURNAL_ADD_SECTION,
    IPC_CHANNELS.JOURNAL_DELETE_SECTION,
    IPC_CHANNELS.JOURNAL_LIST_DATES,
    IPC_CHANNELS.JOURNAL_SEARCH,
    IPC_CHANNELS.JOURNAL_EXPORT_MD,
    IPC_CHANNELS.JOURNAL_EXPORT_ZIP,
    IPC_CHANNELS.JOURNAL_LIST_REFERENCEABLES,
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

  ipcMain.handle(IPC_CHANNELS.JOURNAL_GET_DAY, async (_event, rawDate) => {
    const date = DateKeySchema.parse(rawDate);
    return getJournalDay(date, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_SAVE_DAY, async (_event, rawPayload) => {
    const payload = JournalSaveRequestSchema.parse(rawPayload);
    return saveJournalDay(payload, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_ADD_SECTION, async (_event, rawPayload) => {
    const payload = JournalAddSectionRequestSchema.parse(rawPayload);
    return addJournalSection(payload, appStatePort, configPort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_DELETE_SECTION, async (_event, rawPayload) => {
    const payload = JournalDeleteSectionRequestSchema.parse(rawPayload);
    return deleteJournalSection(payload, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_LIST_DATES, async () => {
    return listJournalDates(appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_SEARCH, async (_event, rawPayload) => {
    const payload = JournalSearchRequestSchema.parse(rawPayload);
    return searchJournal(payload, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_EXPORT_MD, async (_event, rawPayload) => {
    const payload = JournalExportMdRequestSchema.parse(rawPayload);
    return exportJournalMd(payload, appStatePort, journalStorage, exportDialog);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_EXPORT_ZIP, async (_event, rawPayload) => {
    const payload = JournalExportZipRequestSchema.parse(rawPayload);
    return exportJournalZip(payload, appStatePort, journalStorage, exportDialog);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_LIST_REFERENCEABLES, async () => {
    return listReferenceables(appStatePort, journalStorage);
  });
}
