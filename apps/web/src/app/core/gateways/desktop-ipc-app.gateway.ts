import { Injectable } from '@angular/core';
import type { AppPingResponse } from '@cadenze/shared';
import type { AppGateway } from './app.gateway';
import { requireDesktopApi } from './ipc-bridge.helper';

@Injectable()
export class DesktopIpcAppGateway implements AppGateway {
  ping(): Promise<AppPingResponse> {
    return requireDesktopApi().ping();
  }
}
