import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { archiveHabit } from '../application/use-cases/habit/archiveHabit';
import { createHabit } from '../application/use-cases/habit/createHabit';
import { deleteHabit } from '../application/use-cases/habit/deleteHabit';
import { getHabitDayLogs } from '../application/use-cases/habit/getHabitDayLogs';
import { getHabitMonthlyStats } from '../application/use-cases/habit/getHabitMonthlyStats';
import { listHabits } from '../application/use-cases/habit/listHabits';
import { logHabitDay } from '../application/use-cases/habit/logHabitDay';
import { updateHabit } from '../application/use-cases/habit/updateHabit';
import { AppStateFsAdapter } from '../infrastructure/fs-adapters/appStateFsAdapter';
import { HabitFsAdapter } from '../infrastructure/fs-adapters/habitFsAdapter';

describe('Habit use cases & monthly buckets (TF-I3-01..TF-I3-04)', () => {
  const tempDirs: string[] = [];
  const fixedNow = new Date('2026-12-21T12:00:00');

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  async function setupVault() {
    const stateDir = await mkdtemp(path.join(os.tmpdir(), 'cadenze-hab-state-'));
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-hab-vault-'));
    tempDirs.push(stateDir, vaultRoot);

    const appStatePort = new AppStateFsAdapter(stateDir);
    const habitRepo = new HabitFsAdapter();
    await appStatePort.writeState({ activeVaultPath: vaultRoot });

    return { vaultRoot, appStatePort, habitRepo };
  }

  it('TF-I3-01 & TF-I3-03: persists boolean/discrete habits in monthly buckets and recalculates stats retroactively', async () => {
    const { vaultRoot, appStatePort, habitRepo } = await setupVault();

    const boolHabit = await createHabit(
      { name: 'Estirar', modality: 'BOOLEAN', recurrence: 'DAILY', targetThreshold: 1 },
      appStatePort,
      habitRepo,
      fixedNow,
    );
    const discreteHabit = await createHabit(
      { name: 'Leer', modality: 'DISCRETE', recurrence: 'DAILY', targetThreshold: 20, unit: 'pág' },
      appStatePort,
      habitRepo,
      fixedNow,
    );

    await logHabitDay(
      { habitId: boolHabit.id, date: '2026-12-21', completed: true },
      appStatePort,
      habitRepo,
      fixedNow,
    );
    await logHabitDay(
      { habitId: discreteHabit.id, date: '2026-12-20', value: 15 },
      appStatePort,
      habitRepo,
      fixedNow,
    );
    const afterRetroFix = await logHabitDay(
      { habitId: discreteHabit.id, date: '2026-12-20', value: 30 },
      appStatePort,
      habitRepo,
      fixedNow,
    );

    const discreteItem = afterRetroFix.items.find((item) => item.habit.id === discreteHabit.id);
    expect(discreteItem?.entry?.completed).toBe(true);
    expect(discreteItem?.entry?.value).toBe(30);
    expect(discreteItem?.monthlyStats.completedDays).toBe(1);
    expect(discreteItem?.monthlyStats.totalVolume).toBe(30);

    const bucket = await habitRepo.readMonthlyBucket(vaultRoot, '2026-12');
    expect(bucket?.habits[boolHabit.id]?.entries).toHaveLength(1);
    expect(bucket?.habits[discreteHabit.id]?.entries).toHaveLength(1);
  });

  it('TF-I3-02: rejects future habit logs without touching the monthly bucket', async () => {
    const { vaultRoot, appStatePort, habitRepo } = await setupVault();
    const habit = await createHabit(
      { name: 'Correr', modality: 'BOOLEAN', recurrence: 'DAILY', targetThreshold: 1 },
      appStatePort,
      habitRepo,
      fixedNow,
    );

    await expect(
      logHabitDay(
        { habitId: habit.id, date: '2026-12-22', completed: true },
        appStatePort,
        habitRepo,
        fixedNow,
      ),
    ).rejects.toThrowError(/FUTURE_LOG_FORBIDDEN/);

    const bucket = await habitRepo.readMonthlyBucket(vaultRoot, '2026-12');
    expect(bucket).toBeNull();
  });

  it('TF-I3-04: archive hides habit keeping buckets; delete purges definition and bucket entries', async () => {
    const { vaultRoot, appStatePort, habitRepo } = await setupVault();
    const toArchive = await createHabit(
      { name: 'Archivable', modality: 'BOOLEAN', recurrence: 'DAILY', targetThreshold: 1 },
      appStatePort,
      habitRepo,
      fixedNow,
    );
    const toDelete = await createHabit(
      { name: 'Borrable', modality: 'BOOLEAN', recurrence: 'DAILY', targetThreshold: 1 },
      appStatePort,
      habitRepo,
      fixedNow,
    );

    await logHabitDay({ habitId: toArchive.id, date: '2026-12-21', completed: true }, appStatePort, habitRepo, fixedNow);
    await logHabitDay({ habitId: toDelete.id, date: '2026-12-21', completed: true }, appStatePort, habitRepo, fixedNow);

    await archiveHabit({ id: toArchive.id }, appStatePort, habitRepo);
    const activeAfterArchive = await listHabits({ includeArchived: false }, appStatePort, habitRepo);
    expect(activeAfterArchive.map((h) => h.id)).toEqual([toDelete.id]);

    const bucketAfterArchive = await habitRepo.readMonthlyBucket(vaultRoot, '2026-12');
    expect(bucketAfterArchive?.habits[toArchive.id]).toBeDefined();

    await deleteHabit({ id: toDelete.id }, appStatePort, habitRepo);
    const allAfterDelete = await listHabits({ includeArchived: true }, appStatePort, habitRepo);
    expect(allAfterDelete.map((h) => h.id)).toEqual([toArchive.id]);

    const bucketAfterDelete = await habitRepo.readMonthlyBucket(vaultRoot, '2026-12');
    expect(bucketAfterDelete?.habits[toDelete.id]).toBeUndefined();
    expect(bucketAfterDelete?.habits[toArchive.id]).toBeDefined();
  });

  it('defaults heatmapRange to WEEK on create and persists changes on update', async () => {
    const { appStatePort, habitRepo } = await setupVault();

    const created = await createHabit(
      { name: 'Meditar', modality: 'BOOLEAN', recurrence: 'DAILY', targetThreshold: 1 },
      appStatePort,
      habitRepo,
      fixedNow,
    );
    expect(created.heatmapRange).toBe('WEEK');

    const updatedMonth = await updateHabit(
      { id: created.id, heatmapRange: 'MONTH' },
      appStatePort,
      habitRepo,
    );
    expect(updatedMonth.heatmapRange).toBe('MONTH');

    const updatedYear = await updateHabit(
      { id: created.id, heatmapRange: 'YEAR' },
      appStatePort,
      habitRepo,
    );
    expect(updatedYear.heatmapRange).toBe('YEAR');

    const listed = await listHabits({ includeArchived: false }, appStatePort, habitRepo);
    expect(listed.find((h) => h.id === created.id)?.heatmapRange).toBe('YEAR');
  });

  it('tracks WEEKLY boolean across month/year boundary and clears whole week when unchecked', async () => {
    const { appStatePort, habitRepo } = await setupVault();
    const janNow = new Date('2027-01-02T12:00:00');

    const weeklyBool = await createHabit(
      { name: 'Limpieza', modality: 'BOOLEAN', recurrence: 'WEEKLY', targetThreshold: 1 },
      appStatePort,
      habitRepo,
      janNow,
    );

    // Mark completed on Tuesday Dec 29, 2026 (same ISO week as Friday Jan 1, 2027)
    await logHabitDay(
      { habitId: weeklyBool.id, date: '2026-12-29', completed: true },
      appStatePort,
      habitRepo,
      janNow,
    );

    const friLogs = await getHabitDayLogs(
      { date: '2027-01-01' },
      appStatePort,
      habitRepo,
      janNow,
    );
    const friItem = friLogs.items.find((i) => i.habit.id === weeklyBool.id);
    expect(friItem?.entry).toBeNull();
    expect(friItem?.periodProgress?.completed).toBe(true);
    expect(friItem?.periodProgress?.completedOnDate).toBe('2026-12-29');
    expect(friItem?.monthlyStats.currentStreak).toBe(1);

    // Unchecking on Friday clears Tuesday's Dec bucket entry too
    await logHabitDay(
      { habitId: weeklyBool.id, date: '2027-01-01', completed: false },
      appStatePort,
      habitRepo,
      janNow,
    );
    const afterUncheck = await getHabitDayLogs(
      { date: '2027-01-01' },
      appStatePort,
      habitRepo,
      janNow,
    );
    expect(afterUncheck.items.find((i) => i.habit.id === weeklyBool.id)?.periodProgress?.completed).toBe(false);
  });

  it('accumulates WEEKLY discrete habit across days of the week', async () => {
    const { appStatePort, habitRepo } = await setupVault();
    const weekNow = new Date('2026-12-24T12:00:00');

    const weeklyRun = await createHabit(
      { name: 'Correr', modality: 'DISCRETE', recurrence: 'WEEKLY', targetThreshold: 20, unit: 'km' },
      appStatePort,
      habitRepo,
      weekNow,
    );

    await logHabitDay({ habitId: weeklyRun.id, date: '2026-12-21', value: 8 }, appStatePort, habitRepo, weekNow);
    await logHabitDay({ habitId: weeklyRun.id, date: '2026-12-23', value: 12 }, appStatePort, habitRepo, weekNow);

    const thuLogs = await getHabitDayLogs({ date: '2026-12-24' }, appStatePort, habitRepo, weekNow);
    const thuItem = thuLogs.items.find((i) => i.habit.id === weeklyRun.id);
    expect(thuItem?.entry).toBeNull();
    expect(thuItem?.periodProgress).toMatchObject({
      currentValue: 20,
      targetValue: 20,
      completed: true,
      streakUnit: 'w',
    });
    expect(thuItem?.monthlyStats.currentStreak).toBe(1);

    const monthlyStats = await getHabitMonthlyStats(
      { habitId: weeklyRun.id, month: '2026-12' },
      appStatePort,
      habitRepo,
      weekNow,
    );
    expect(monthlyStats.currentStreak).toBe(thuItem?.monthlyStats.currentStreak);
    expect(monthlyStats.maxStreak).toBe(thuItem?.monthlyStats.maxStreak);
  });
});
