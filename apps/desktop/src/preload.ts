import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, type CadenzeApi } from '@cadenze/shared';

const api: CadenzeApi = {
  ping: () => ipcRenderer.invoke(IPC_CHANNELS.APP_PING),
};

contextBridge.exposeInMainWorld('cadenzeApi', api);
