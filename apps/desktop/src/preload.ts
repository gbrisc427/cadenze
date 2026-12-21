import { contextBridge, ipcRenderer } from 'electron';
import type {
  CadenzeApi,
  IpcChannel,
  JournalAddSectionRequest,
  JournalDeleteSectionRequest,
  JournalExportMdRequest,
  JournalExportZipRequest,
  JournalSaveRequest,
  JournalSearchRequest,
  UserConfigUpdate,
  VaultCreateRequest,
  VaultPathRequest,
} from '@cadenze/shared';

/**
 * Electron preload scripts running with `sandbox: true` can only `require('electron')` at runtime.
 * Keep channel names as typed literals synced against `@cadenze/shared`'s `IpcChannel` union.
 */
const CHANNELS = {
  APP_PING: 'app:ping',
  VAULT_STATUS: 'vault:status',
  VAULT_SELECT: 'vault:select',
  VAULT_CREATE: 'vault:create',
  VAULT_OPEN: 'vault:open',
  VAULT_RELOCATE: 'vault:relocate',
  CONFIG_GET: 'config:get',
  CONFIG_UPDATE: 'config:update',
  JOURNAL_GET_DAY: 'journal:getDay',
  JOURNAL_SAVE_DAY: 'journal:saveDay',
  JOURNAL_ADD_SECTION: 'journal:addSection',
  JOURNAL_DELETE_SECTION: 'journal:deleteSection',
  JOURNAL_LIST_DATES: 'journal:listDates',
  JOURNAL_SEARCH: 'journal:search',
  JOURNAL_EXPORT_MD: 'journal:exportMd',
  JOURNAL_EXPORT_ZIP: 'journal:exportZip',
  JOURNAL_LIST_REFERENCEABLES: 'journal:listReferenceables',
} as const satisfies Record<string, IpcChannel>;

const api: CadenzeApi = {
  ping: () => ipcRenderer.invoke(CHANNELS.APP_PING),
  vault: {
    getStatus: () => ipcRenderer.invoke(CHANNELS.VAULT_STATUS),
    selectFolder: () => ipcRenderer.invoke(CHANNELS.VAULT_SELECT),
    create: (payload: VaultCreateRequest) =>
      ipcRenderer.invoke(CHANNELS.VAULT_CREATE, payload),
    open: (payload: VaultPathRequest) =>
      ipcRenderer.invoke(CHANNELS.VAULT_OPEN, payload),
    relocate: (payload: VaultPathRequest) =>
      ipcRenderer.invoke(CHANNELS.VAULT_RELOCATE, payload),
  },
  config: {
    get: () => ipcRenderer.invoke(CHANNELS.CONFIG_GET),
    update: (payload: UserConfigUpdate) =>
      ipcRenderer.invoke(CHANNELS.CONFIG_UPDATE, payload),
  },
  journal: {
    getDay: (date: string) => ipcRenderer.invoke(CHANNELS.JOURNAL_GET_DAY, date),
    saveDay: (payload: JournalSaveRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_SAVE_DAY, payload),
    addSection: (payload: JournalAddSectionRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_ADD_SECTION, payload),
    deleteSection: (payload: JournalDeleteSectionRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_DELETE_SECTION, payload),
    listDates: () => ipcRenderer.invoke(CHANNELS.JOURNAL_LIST_DATES),
    search: (payload: JournalSearchRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_SEARCH, payload),
    exportMd: (payload: JournalExportMdRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_EXPORT_MD, payload),
    exportZip: (payload: JournalExportZipRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_EXPORT_ZIP, payload),
    listReferenceables: () => ipcRenderer.invoke(CHANNELS.JOURNAL_LIST_REFERENCEABLES),
  },
};

contextBridge.exposeInMainWorld('cadenzeApi', api);
