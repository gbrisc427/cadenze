import { InjectionToken } from '@angular/core';
import type { AppPingResponse } from '@cadenze/shared';

export interface AppGateway {
  ping(): Promise<AppPingResponse>;
}

/**
 * Token de inyeccion desacoplado de Electron.
 * En BETA v0.1 se provee DesktopIpcAppGateway; en la futura version Cloud se sustituira por HttpAppGateway.
 */
export const APP_GATEWAY = new InjectionToken<AppGateway>('APP_GATEWAY');
