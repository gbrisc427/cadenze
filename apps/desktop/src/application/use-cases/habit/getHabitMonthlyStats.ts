import {
  HabitMonthlyStatsRequestSchema,
  type HabitMonthlyStats,
  type HabitMonthlyStatsRequest,
} from '@cadenze/shared';
import {
  computeMonthlyHabitStats,
  emptyHabitMonthlyStats,
} from '../../../domain/habit/habitRules';
import { getTodayDateKey } from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function getHabitMonthlyStats(
  rawRequest: HabitMonthlyStatsRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  now: Date = new Date(),
): Promise<HabitMonthlyStats> {
  const request = HabitMonthlyStatsRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const [habits, bucket] = await Promise.all([
    habitRepo.readHabits(vaultRoot),
    habitRepo.readMonthlyBucket(vaultRoot, request.month),
  ]);

  const habit = habits.find((item) => item.id === request.habitId);
  if (!habit) {
    throw new Error(`HABIT_NOT_FOUND: ${request.habitId}`);
  }

  const entries = bucket?.habits[habit.id]?.entries ?? [];
  if (entries.length === 0) {
    return emptyHabitMonthlyStats();
  }

  return computeMonthlyHabitStats(habit, entries, request.month, getTodayDateKey(now));
}
