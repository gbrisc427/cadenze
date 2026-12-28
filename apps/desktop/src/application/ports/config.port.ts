import type { UserConfig } from '@cadenze/shared';

export interface ConfigPort {
  readConfig(vaultRoot: string): Promise<UserConfig | null>;
  writeConfig(vaultRoot: string, config: UserConfig): Promise<void>;
}
