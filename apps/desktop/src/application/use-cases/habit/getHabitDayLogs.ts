import {
  HabitDayLogsRequestSchema,
  type HabitDayItem,
  type HabitDayLogsRequest,
  type HabitDayLogsResult,
} from '@cadenze/shared';
import {
  computeHabitPeriodProgress,
  computeHabitPeriodStreaks,
  computeMonthlyHabitStats,
  emptyHabitMonthlyStats,
  type HabitDateEntryInput,
} from '../../../domain/habit/habitRules';
import { getTodayDateKey } from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { indexHabitBucketsByDate, loadAllHabitBuckets } from '../../shared/bucketLoader';
import { requireActiveVaultPath } from '../../shared/vaultSession';

export async function getHabitDayLogs(
  rawRequest: HabitDayLogsRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  now: Date = new Date(),
): Promise<HabitDayLogsResult> {
  const { date } = HabitDayLogsRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const month = date.slice(0, 7);
  const day = Number(date.slice(8, 10));
  const today = getTodayDateKey(now);

  const [habits, validBuckets] = await Promise.all([
    habitRepo.readHabits(vaultRoot),
    loadAllHabitBuckets(vaultRoot, habitRepo),
  ]);

  const currentMonthBucket = validBuckets.find((b) => b.month === month) ?? null;
  const entriesByHabitId = indexHabitBucketsByDate(validBuckets);

  const activeHabits = habits.filter((habit) => !habit.archived);
  const items: HabitDayItem[] = activeHabits.map((habit) => {
    const record = currentMonthBucket?.habits[habit.id];
    const entries = record?.entries ?? [];
    const entry = entries.find((item) => item.day === day) ?? null;
    const habitEntries = entriesByHabitId.get(habit.id) ?? new Map<string, HabitDateEntryInput>();

    const baseStats =
      entries.length > 0
        ? computeMonthlyHabitStats(habit, entries, month, today)
        : emptyHabitMonthlyStats();
    const { currentStreak, maxStreak } = computeHabitPeriodStreaks(habit, habitEntries, today);
    const periodProgress = computeHabitPeriodProgress(habit, habitEntries, date);

    return {
      habit,
      entry,
      monthlyStats: {
        ...baseStats,
        currentStreak,
        maxStreak,
      },
      periodProgress,
    };
  });

  return { date, month, items };
}
