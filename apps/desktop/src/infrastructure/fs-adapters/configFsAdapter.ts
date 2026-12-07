import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { UserConfigSchema, type UserConfig } from '@cadenze/shared';
import type { ConfigPort } from '../../application/ports';
import { resolveSafeVaultPath } from '../../domain/shared/vaultPathGuard';
import { atomicWriteFile } from './atomicWrite';

const CONFIG_RELATIVE_PATH = '.cadenze/config.json';

export class ConfigFsAdapter implements ConfigPort {
  async readConfig(vaultRoot: string): Promise<UserConfig | null> {
    const configPath = resolveSafeVaultPath(vaultRoot, CONFIG_RELATIVE_PATH);
    if (!existsSync(configPath)) {
      return null;
    }

    const raw = await readFile(configPath, 'utf8');
    return UserConfigSchema.parse(JSON.parse(raw));
  }

  async writeConfig(vaultRoot: string, config: UserConfig): Promise<void> {
    const validated = UserConfigSchema.parse(config);
    await atomicWriteFile(
      vaultRoot,
      CONFIG_RELATIVE_PATH,
      `${JSON.stringify(validated, null, 2)}\n`,
    );
  }
}
