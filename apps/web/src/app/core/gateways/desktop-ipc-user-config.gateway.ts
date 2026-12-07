import { Injectable } from '@angular/core';
import {
  createDefaultUserConfig,
  type UserConfig,
  type UserConfigUpdate,
} from '@cadenze/shared';
import type { UserConfigGateway } from './user-config.gateway';

@Injectable()
export class DesktopIpcUserConfigGateway implements UserConfigGateway {
  private browserFallbackConfig: UserConfig = createDefaultUserConfig({
    onboardingCompleted: true,
  });

  async get(): Promise<UserConfig> {
    if (window.cadenzeApi?.config) {
      return window.cadenzeApi.config.get();
    }
    return this.browserFallbackConfig;
  }

  async update(payload: UserConfigUpdate): Promise<UserConfig> {
    if (window.cadenzeApi?.config) {
      return window.cadenzeApi.config.update(payload);
    }

    this.browserFallbackConfig = {
      ...this.browserFallbackConfig,
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    return this.browserFallbackConfig;
  }
}
