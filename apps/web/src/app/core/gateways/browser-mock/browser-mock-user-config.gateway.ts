import { Injectable } from '@angular/core';
import {
  createDefaultUserConfig,
  type UserConfig,
  type UserConfigUpdate,
} from '@cadenze/shared';
import type { UserConfigGateway } from '../user-config.gateway';

@Injectable()
export class BrowserMockUserConfigGateway implements UserConfigGateway {
  private config: UserConfig = createDefaultUserConfig({ onboardingCompleted: true });

  async get(): Promise<UserConfig> {
    return this.config;
  }

  async update(payload: UserConfigUpdate): Promise<UserConfig> {
    this.config = {
      ...this.config,
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    return this.config;
  }
}
