import { Injectable } from '@angular/core';
import type { AppPingResponse, CadenzeApi } from '@cadenze/shared';
import type { AppGateway } from './app.gateway';

declare global {
  interface Window {
    cadenzeApi?: CadenzeApi;
  }
}

@Injectable()
export class DesktopIpcAppGateway implements AppGateway {
  async ping(): Promise<AppPingResponse> {
    if (window.cadenzeApi) {
      return window.cadenzeApi.ping();
    }

    return {
      ok: true,
      appVersion: '0.1.0-beta.0 (browser-fallback)',
      platform: 'browser',
      electronVersion: 'none',
      nodeVersion: 'none',
      timestamp: new Date().toISOString(),
    };
  }
}
