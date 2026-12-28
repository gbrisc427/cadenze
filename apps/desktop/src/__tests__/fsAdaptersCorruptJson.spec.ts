import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { GoalFsAdapter } from '../infrastructure/fs-adapters/goalFsAdapter';
import { HabitFsAdapter } from '../infrastructure/fs-adapters/habitFsAdapter';
import { StateFsAdapter } from '../infrastructure/fs-adapters/stateFsAdapter';

describe('FS adapters corrupt JSON, ENOENT & intra-vault traversal guards', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  it('returns empty arrays/null on missing files (ENOENT)', async () => {
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-enoent-'));
    tempDirs.push(vaultRoot);

    const habitRepo = new HabitFsAdapter();
    const stateRepo = new StateFsAdapter();
    const goalRepo = new GoalFsAdapter();

    expect(await habitRepo.readHabits(vaultRoot)).toEqual([]);
    expect(await habitRepo.readMonthlyBucket(vaultRoot, '2026-12')).toBeNull();
    expect(await habitRepo.listBucketMonths(vaultRoot)).toEqual([]);
    expect(await stateRepo.readStates(vaultRoot)).toEqual([]);
    expect(await goalRepo.readGoals(vaultRoot)).toEqual([]);
  });

  it('throws CORRUPT_VAULT_FILE on malformed JSON or Zod schema mismatch', async () => {
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-corrupt-'));
    tempDirs.push(vaultRoot);

    await mkdir(path.join(vaultRoot, '.cadenze'), { recursive: true });
    await writeFile(path.join(vaultRoot, '.cadenze', 'habits.json'), '{not-valid-json', 'utf8');
    await writeFile(
      path.join(vaultRoot, '.cadenze', 'goals.json'),
      JSON.stringify([{ title: 'Missing required fields' }]),
      'utf8',
    );

    await expect(new HabitFsAdapter().readHabits(vaultRoot)).rejects.toThrowError(
      /CORRUPT_VAULT_FILE/,
    );
    await expect(new GoalFsAdapter().readGoals(vaultRoot)).rejects.toThrowError(
      /CORRUPT_VAULT_FILE/,
    );
  });

  it('blocks intra-vault month traversal in MonthlyBucketStore', async () => {
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-month-guard-'));
    tempDirs.push(vaultRoot);

    const habitRepo = new HabitFsAdapter();
    await expect(habitRepo.readMonthlyBucket(vaultRoot, '../config')).rejects.toThrow();
  });
});
