import { Injectable } from '@angular/core';
import type { UserConfig, UserConfigUpdate } from '@cadenze/shared';
import { requireIpcNamespace } from './ipc-bridge.helper';
import type { UserConfigGateway } from './user-config.gateway';

@Injectable()
export class DesktopIpcUserConfigGateway implements UserConfigGateway {
  private get config() {
    return requireIpcNamespace('config', 'Configuración');
  }

  get(): Promise<UserConfig> {
    return this.config.get();
  }

  update(payload: UserConfigUpdate): Promise<UserConfig> {
    return this.config.update(payload);
  }
}
