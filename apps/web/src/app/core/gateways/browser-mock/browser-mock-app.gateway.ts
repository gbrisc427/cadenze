import { Injectable } from '@angular/core';
import type { AppPingResponse } from '@cadenze/shared';
import type { AppGateway } from '../app.gateway';

@Injectable()
export class BrowserMockAppGateway implements AppGateway {
  async ping(): Promise<AppPingResponse> {
    return {
      ok: true,
      appVersion: '0.1.0-beta.0 (browser-preview)',
      platform: 'browser',
      electronVersion: 'none',
      nodeVersion: 'none',
      timestamp: new Date().toISOString(),
    };
  }
}
