import {
  HabitMonthlyStatsRequestSchema,
  type HabitMonthlyStats,
  type HabitMonthlyStatsRequest,
} from '@cadenze/shared';
import {
  computeHabitPeriodStreaks,
  computeMonthlyHabitStats,
  emptyHabitMonthlyStats,
  type HabitDateEntryInput,
} from '../../../domain/habit/habitRules';
import { getTodayDateKey } from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { indexHabitBucketsByDate, loadAllHabitBuckets } from '../../shared/bucketLoader';
import { requireActiveVaultPath } from '../../shared/vaultSession';

export async function getHabitMonthlyStats(
  rawRequest: HabitMonthlyStatsRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  now: Date = new Date(),
): Promise<HabitMonthlyStats> {
  const request = HabitMonthlyStatsRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const [habits, validBuckets] = await Promise.all([
    habitRepo.readHabits(vaultRoot),
    loadAllHabitBuckets(vaultRoot, habitRepo),
  ]);

  const habit = habits.find((item) => item.id === request.habitId);
  if (!habit) {
    throw new Error(`HABIT_NOT_FOUND: ${request.habitId}`);
  }

  const currentBucket = validBuckets.find((b) => b.month === request.month) ?? null;
  const entries = currentBucket?.habits[habit.id]?.entries ?? [];
  const entriesByHabitId = indexHabitBucketsByDate(validBuckets);
  const habitEntries = entriesByHabitId.get(habit.id) ?? new Map<string, HabitDateEntryInput>();

  const today = getTodayDateKey(now);
  const baseStats =
    entries.length > 0
      ? computeMonthlyHabitStats(habit, entries, request.month, today)
      : emptyHabitMonthlyStats();
  const { currentStreak, maxStreak } = computeHabitPeriodStreaks(habit, habitEntries, today);

  return {
    ...baseStats,
    currentStreak,
    maxStreak,
  };
}
