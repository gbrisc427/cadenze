import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import type { VaultPort } from '../../application/ports';
import { VAULT_PATHS } from '../../domain/shared/vaultLayout';
import { resolveSafeVaultPath } from './vaultPathGuard';

const REQUIRED_VAULT_DIRS = [
  VAULT_PATHS.JOURNALS_DIR,
  VAULT_PATHS.META_DIR,
  VAULT_PATHS.JOURNAL_INDEX_DIR,
  VAULT_PATHS.HABIT_LOGS_DIR,
  VAULT_PATHS.STATE_LOGS_DIR,
] as const;

export class VaultFsAdapter implements VaultPort {
  async directoryExists(dirPath: string): Promise<boolean> {
    try {
      const info = await stat(dirPath);
      return info.isDirectory();
    } catch {
      return false;
    }
  }

  async ensureVaultStructure(vaultRoot: string): Promise<void> {
    const resolvedRoot = path.resolve(vaultRoot);
    await mkdir(resolvedRoot, { recursive: true });

    for (const relDir of REQUIRED_VAULT_DIRS) {
      const safeDir = resolveSafeVaultPath(resolvedRoot, relDir);
      await mkdir(safeDir, { recursive: true });
    }
  }
}
