import { UserConfigSchema, type UserConfig } from '@cadenze/shared';
import type { ConfigPort } from '../../application/ports';
import { VAULT_PATHS } from '../../domain/shared/vaultLayout';
import { readValidatedVaultJson, writeValidatedVaultJson } from './jsonFileStore';

export class ConfigFsAdapter implements ConfigPort {
  async readConfig(vaultRoot: string): Promise<UserConfig | null> {
    return readValidatedVaultJson<UserConfig | null>(
      vaultRoot,
      VAULT_PATHS.CONFIG,
      UserConfigSchema.nullable(),
      null,
    );
  }

  async writeConfig(vaultRoot: string, config: UserConfig): Promise<void> {
    await writeValidatedVaultJson(vaultRoot, VAULT_PATHS.CONFIG, UserConfigSchema, config);
  }
}
