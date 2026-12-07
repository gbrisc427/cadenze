import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { atomicWriteFile } from '../infrastructure/fs-adapters/atomicWrite';
import { resolveSafeVaultPath } from '../domain/shared/vaultPathGuard';

describe('atomicWriteFile & vaultPathGuard', () => {
  const createdDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(
      createdDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
    );
  });

  it('writes files atomically inside nested vault directories', async () => {
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-'));
    createdDirs.push(vaultRoot);

    const writtenPath = await atomicWriteFile(
      vaultRoot,
      'journals/2026/12/2026-12-07.md',
      '10:30 _______________________________________________________________\n# Inicio\n',
    );

    const content = await readFile(writtenPath, 'utf8');
    expect(content).toContain('# Inicio');
  });

  it('blocks path traversal attempts outside the vault root', async () => {
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-'));
    createdDirs.push(vaultRoot);

    expect(() => resolveSafeVaultPath(vaultRoot, '../outside.txt')).toThrowError(
      /Path traversal blocked/,
    );
    await expect(atomicWriteFile(vaultRoot, '../../secret.json', '{}')).rejects.toThrowError(
      /Path traversal blocked/,
    );
  });
});
