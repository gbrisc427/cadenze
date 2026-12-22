import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { archiveState } from '../application/use-cases/state/archiveState';
import { createState } from '../application/use-cases/state/createState';
import { deleteState } from '../application/use-cases/state/deleteState';
import { getStateHistory } from '../application/use-cases/state/getStateHistory';
import { listStates } from '../application/use-cases/state/listStates';
import { logStateDay } from '../application/use-cases/state/logStateDay';
import { updateState } from '../application/use-cases/state/updateState';
import { AppStateFsAdapter } from '../infrastructure/fs-adapters/appStateFsAdapter';
import { StateFsAdapter } from '../infrastructure/fs-adapters/stateFsAdapter';

describe('State use cases & monthly buckets (TF-I4-01..TF-I4-03)', () => {
  const tempDirs: string[] = [];
  const fixedNow = new Date('2026-12-21T12:00:00');

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  async function setupVault() {
    const stateDir = await mkdtemp(path.join(os.tmpdir(), 'cadenze-est-state-'));
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-est-vault-'));
    tempDirs.push(stateDir, vaultRoot);

    const appStatePort = new AppStateFsAdapter(stateDir);
    const stateRepo = new StateFsAdapter();
    await appStatePort.writeState({ activeVaultPath: vaultRoot });

    return { vaultRoot, appStatePort, stateRepo };
  }

  it('TF-I4-01 & TF-I4-02: rejects out-of-range values and computes [4, 0, null] average as 2.0', async () => {
    const { vaultRoot, appStatePort, stateRepo } = await setupVault();
    const state = await createState(
      { name: 'Estrés', minScale: 0, maxScale: 10, unit: '/10' },
      appStatePort,
      stateRepo,
      fixedNow,
    );

    await expect(
      logStateDay({ stateId: state.id, date: '2026-12-21', value: 12 }, appStatePort, stateRepo, fixedNow),
    ).rejects.toThrowError(/INVALID_STATE_VALUE/);
    expect(await stateRepo.readMonthlyBucket(vaultRoot, '2026-12')).toBeNull();

    await logStateDay({ stateId: state.id, date: '2026-12-19', value: 4 }, appStatePort, stateRepo, fixedNow);
    await logStateDay({ stateId: state.id, date: '2026-12-20', value: 0 }, appStatePort, stateRepo, fixedNow);
    const afterNull = await logStateDay(
      { stateId: state.id, date: '2026-12-21', value: null },
      appStatePort,
      stateRepo,
      fixedNow,
    );

    const item = afterNull.items.find((entry) => entry.state.id === state.id);
    expect(item?.entry?.value).toBeNull();
    expect(item?.monthlyStats).toEqual({
      recordedDays: 2,
      average: 2,
      min: 0,
      max: 4,
    });

    const history = await getStateHistory({ stateId: state.id }, appStatePort, stateRepo);
    expect(history.points).toHaveLength(3);
    expect(history.points[1]?.value).toBe(0);
    expect(history.points[2]?.value).toBeNull();
    expect(history.summary.average).toBe(2);
  });

  it('TF-I4-03: blocks future dates, supports retroactive correction and archive vs delete', async () => {
    const { vaultRoot, appStatePort, stateRepo } = await setupVault();
    const toArchive = await createState(
      { name: 'Energía', minScale: 1, maxScale: 10 },
      appStatePort,
      stateRepo,
      fixedNow,
    );
    const toDelete = await createState(
      { name: 'Foco', minScale: 1, maxScale: 5 },
      appStatePort,
      stateRepo,
      fixedNow,
    );

    await expect(
      logStateDay({ stateId: toArchive.id, date: '2026-12-22', value: 7 }, appStatePort, stateRepo, fixedNow),
    ).rejects.toThrowError(/FUTURE_LOG_FORBIDDEN/);

    await logStateDay({ stateId: toArchive.id, date: '2026-12-20', value: 4 }, appStatePort, stateRepo, fixedNow);
    await logStateDay({ stateId: toArchive.id, date: '2026-12-20', value: 8 }, appStatePort, stateRepo, fixedNow);
    await logStateDay({ stateId: toDelete.id, date: '2026-12-20', value: 3 }, appStatePort, stateRepo, fixedNow);

    await archiveState({ id: toArchive.id }, appStatePort, stateRepo);
    expect((await listStates({ includeArchived: false }, appStatePort, stateRepo)).map((s) => s.id)).toEqual([
      toDelete.id,
    ]);
    expect((await stateRepo.readMonthlyBucket(vaultRoot, '2026-12'))?.states[toArchive.id]).toBeDefined();

    await deleteState({ id: toDelete.id }, appStatePort, stateRepo);
    expect((await listStates({ includeArchived: true }, appStatePort, stateRepo)).map((s) => s.id)).toEqual([
      toArchive.id,
    ]);
    expect((await stateRepo.readMonthlyBucket(vaultRoot, '2026-12'))?.states[toDelete.id]).toBeUndefined();
  });

  it('defaults chartRange to MONTH on create and persists changes on update', async () => {
    const { appStatePort, stateRepo } = await setupVault();
    const created = await createState(
      { name: 'Sueño', minScale: 0, maxScale: 12, unit: 'h' },
      appStatePort,
      stateRepo,
      fixedNow,
    );
    expect(created.chartRange).toBe('MONTH');

    const updatedWeek = await updateState(
      { id: created.id, chartRange: 'WEEK' },
      appStatePort,
      stateRepo,
    );
    expect(updatedWeek.chartRange).toBe('WEEK');

    const updatedYear = await updateState(
      { id: created.id, chartRange: 'YEAR' },
      appStatePort,
      stateRepo,
    );
    expect(updatedYear.chartRange).toBe('YEAR');

    const listed = await listStates({ includeArchived: false }, appStatePort, stateRepo);
    expect(listed.find((s) => s.id === created.id)?.chartRange).toBe('YEAR');
  });
});
