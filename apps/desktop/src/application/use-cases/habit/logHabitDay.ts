import {
  HabitLogDayRequestSchema,
  type HabitDayLogsResult,
  type HabitLogDayRequest,
  type HabitMonthlyBucket,
} from '@cadenze/shared';
import {
  assertHabitDateNotFuture,
  clearHabitEntriesInRange,
  getPeriodBoundsUtc,
  upsertHabitBucketEntry,
} from '../../../domain/habit/habitRules';
import { getTodayDateKey } from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, GoalStatusSyncPort, HabitRepositoryPort } from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';
import { getHabitDayLogs } from './getHabitDayLogs';

export async function logHabitDay(
  rawRequest: HabitLogDayRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  now: Date = new Date(),
  goalStatusSync?: GoalStatusSyncPort,
): Promise<HabitDayLogsResult> {
  const request = HabitLogDayRequestSchema.parse(rawRequest);
  const today = getTodayDateKey(now);
  assertHabitDateNotFuture(request.date, today);

  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const habits = await habitRepo.readHabits(vaultRoot);
  const habit = habits.find((item) => item.id === request.habitId);
  if (!habit) {
    throw new Error(`HABIT_NOT_FOUND: ${request.habitId}`);
  }

  // Unchecking a WEEKLY/MONTHLY boolean habit clears all checks in that period
  // (including ISO weeks crossing month/year boundaries).
  if (habit.modality === 'BOOLEAN' && habit.recurrence !== 'DAILY' && request.completed === false) {
    const { periodStart, periodEnd } = getPeriodBoundsUtc(habit.recurrence, request.date);
    const spannedMonths = Array.from(
      new Set([periodStart.slice(0, 7), periodEnd.slice(0, 7)]),
    );
    const requestedMonth = request.date.slice(0, 7);
    const requestedDay = Number(request.date.slice(8, 10));

    for (const targetMonth of spannedMonths) {
      const existing = await habitRepo.readMonthlyBucket(vaultRoot, targetMonth);
      if (existing) {
        let updated = clearHabitEntriesInRange(existing, habit, periodStart, periodEnd, today);
        if (targetMonth === requestedMonth) {
          updated = upsertHabitBucketEntry(updated, habit, requestedDay, { completed: false }, today);
        }
        await habitRepo.writeMonthlyBucket(vaultRoot, updated);
      } else if (targetMonth === requestedMonth) {
        const created = upsertHabitBucketEntry(
          { month: targetMonth, habits: {} },
          habit,
          requestedDay,
          { completed: false },
          today,
        );
        await habitRepo.writeMonthlyBucket(vaultRoot, created);
      }
    }

    if (goalStatusSync) {
      await goalStatusSync.syncForVault(vaultRoot);
    }
    return getHabitDayLogs({ date: request.date }, appStatePort, habitRepo, now);
  }

  const month = request.date.slice(0, 7);
  const day = Number(request.date.slice(8, 10));
  const currentBucket: HabitMonthlyBucket = (await habitRepo.readMonthlyBucket(
    vaultRoot,
    month,
  )) ?? { month, habits: {} };

  const nextBucket = upsertHabitBucketEntry(
    currentBucket,
    habit,
    day,
    { completed: request.completed, value: request.value },
    today,
  );

  await habitRepo.writeMonthlyBucket(vaultRoot, nextBucket);
  if (goalStatusSync) {
    await goalStatusSync.syncForVault(vaultRoot);
  }
  return getHabitDayLogs({ date: request.date }, appStatePort, habitRepo, now);
}
