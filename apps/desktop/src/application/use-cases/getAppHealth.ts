import { AppPingResponseSchema, type AppPingResponse } from '@cadenze/shared';

export interface AppRuntimeInfo {
  appVersion: string;
  platform: string;
  electronVersion: string;
  nodeVersion: string;
}

/**
 * Caso de uso puro para comprobar la salud del proceso Main y devolver metadatos del entorno.
 */
export function getAppHealth(runtime: AppRuntimeInfo): AppPingResponse {
  return AppPingResponseSchema.parse({
    ok: true,
    appVersion: runtime.appVersion,
    platform: runtime.platform,
    electronVersion: runtime.electronVersion,
    nodeVersion: runtime.nodeVersion,
    timestamp: new Date().toISOString(),
  });
}
