import { InjectionToken } from '@angular/core';
import type { UserConfig, UserConfigUpdate } from '@cadenze/shared';

export interface UserConfigGateway {
  get(): Promise<UserConfig>;
  update(payload: UserConfigUpdate): Promise<UserConfig>;
}

export const USER_CONFIG_GATEWAY = new InjectionToken<UserConfigGateway>('USER_CONFIG_GATEWAY');
