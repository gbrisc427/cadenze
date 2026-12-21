import { contextBridge, ipcRenderer } from 'electron';
import type {
  CadenzeApi,
  IpcChannel,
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
};

contextBridge.exposeInMainWorld('cadenzeApi', api);
