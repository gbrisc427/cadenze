import { existsSync } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import type { VaultPort } from '../../application/ports';
import { resolveSafeVaultPath } from '../../domain/shared/vaultPathGuard';

const VAULT_SUBDIRECTORIES = [
  '.cadenze',
  '.cadenze/journal-index',
  '.cadenze/habit-logs',
  '.cadenze/state-logs',
  'journals',
] as const;

export class VaultFsAdapter implements VaultPort {
  constructor(
    private readonly folderPicker: () => Promise<string | null> = async () => null,
  ) {}

  async selectVaultDirectory(): Promise<string | null> {
    return this.folderPicker();
  }

  async directoryExists(dirPath: string): Promise<boolean> {
    if (!dirPath || !existsSync(dirPath)) {
      return false;
    }

    try {
      const info = await stat(dirPath);
      return info.isDirectory();
    } catch {
      return false;
    }
  }

  async ensureVaultStructure(vaultRoot: string): Promise<void> {
    const normalizedRoot = path.resolve(vaultRoot);
    await mkdir(normalizedRoot, { recursive: true });

    for (const relDir of VAULT_SUBDIRECTORIES) {
      const safeDir = resolveSafeVaultPath(normalizedRoot, relDir);
      await mkdir(safeDir, { recursive: true });
    }
  }

  async hasConfigFile(vaultRoot: string): Promise<boolean> {
    const configPath = resolveSafeVaultPath(vaultRoot, '.cadenze/config.json');
    return existsSync(configPath);
  }
}
