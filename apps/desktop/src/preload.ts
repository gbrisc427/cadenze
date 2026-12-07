import { contextBridge, ipcRenderer } from 'electron';
import {
  IPC_CHANNELS,
  type CadenzeApi,
  type UserConfigUpdate,
  type VaultCreateRequest,
  type VaultPathRequest,
} from '@cadenze/shared';

const api: CadenzeApi = {
  ping: () => ipcRenderer.invoke(IPC_CHANNELS.APP_PING),
  vault: {
    getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.VAULT_STATUS),
    selectFolder: () => ipcRenderer.invoke(IPC_CHANNELS.VAULT_SELECT),
    create: (payload: VaultCreateRequest) =>
      ipcRenderer.invoke(IPC_CHANNELS.VAULT_CREATE, payload),
    open: (payload: VaultPathRequest) =>
      ipcRenderer.invoke(IPC_CHANNELS.VAULT_OPEN, payload),
    relocate: (payload: VaultPathRequest) =>
      ipcRenderer.invoke(IPC_CHANNELS.VAULT_RELOCATE, payload),
  },
  config: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.CONFIG_GET),
    update: (payload: UserConfigUpdate) =>
      ipcRenderer.invoke(IPC_CHANNELS.CONFIG_UPDATE, payload),
  },
};

contextBridge.exposeInMainWorld('cadenzeApi', api);
