import { readdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { atomicWriteFile } from '../infrastructure/fs-adapters/atomicWrite';
import { resolveSafeVaultPath } from '../infrastructure/fs-adapters/vaultPathGuard';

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

  it('handles 20 concurrent writes to the same file without collisions or orphan .tmp files', async () => {
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-'));
    createdDirs.push(vaultRoot);

    const writes = Array.from({ length: 20 }, (_, idx) =>
      atomicWriteFile(vaultRoot, '.cadenze/concurrent.json', JSON.stringify({ seq: idx })),
    );
    await Promise.all(writes);

    const dirEntries = await readdir(path.join(vaultRoot, '.cadenze'));
    expect(dirEntries).toEqual(['concurrent.json']);

    const finalContent = JSON.parse(
      await readFile(path.join(vaultRoot, '.cadenze/concurrent.json'), 'utf8'),
    ) as { seq: number };
    expect(finalContent.seq).toBeGreaterThanOrEqual(0);
    expect(finalContent.seq).toBeLessThan(20);
  });

  it('blocks path traversal, absolute paths, sibling prefixes, null bytes, and empty/root paths', async () => {
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-'));
    createdDirs.push(vaultRoot);
    const siblingName = `${path.basename(vaultRoot)}-evil`;

    expect(() => resolveSafeVaultPath(vaultRoot, '../outside.txt')).toThrowError(
      /Path traversal blocked/,
    );
    expect(() => resolveSafeVaultPath(vaultRoot, `../${siblingName}/secret.json`)).toThrowError(
      /Path traversal blocked/,
    );
    expect(() => resolveSafeVaultPath(vaultRoot, '/etc/passwd')).toThrowError(
      /Invalid vault relative path/,
    );
    expect(() => resolveSafeVaultPath(vaultRoot, '')).toThrowError(/Invalid vault relative path/);
    expect(() => resolveSafeVaultPath(vaultRoot, '.')).toThrowError(/Invalid vault relative path/);
    expect(() => resolveSafeVaultPath(vaultRoot, 'notes\0.md')).toThrowError(
      /Invalid vault relative path/,
    );
    expect(resolveSafeVaultPath(vaultRoot, '.', { allowRoot: true })).toBe(path.resolve(vaultRoot));

    await expect(atomicWriteFile(vaultRoot, '../../secret.json', '{}')).rejects.toThrowError(
      /Path traversal blocked/,
    );
  });
});
