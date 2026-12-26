import {
  HabitDayLogsRequestSchema,
  type HabitDayItem,
  type HabitDayLogsRequest,
  type HabitDayLogsResult,
  type HabitMonthlyBucket,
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
import { requireActiveVault } from '../journal/helpers';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export async function getHabitDayLogs(
  rawRequest: HabitDayLogsRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  now: Date = new Date(),
): Promise<HabitDayLogsResult> {
  const { date } = HabitDayLogsRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const month = date.slice(0, 7);
  const day = Number(date.slice(8, 10));
  const today = getTodayDateKey(now);

  const [habits, bucketMonths] = await Promise.all([
    habitRepo.readHabits(vaultRoot),
    habitRepo.listBucketMonths(vaultRoot),
  ]);

  const loadedBuckets = await Promise.all(
    bucketMonths.map((m) => habitRepo.readMonthlyBucket(vaultRoot, m)),
  );
  const validBuckets = loadedBuckets.filter((b): b is HabitMonthlyBucket => b !== null);
  const currentMonthBucket = validBuckets.find((b) => b.month === month) ?? null;

  const entriesByHabitId = new Map<string, Map<string, HabitDateEntryInput>>();
  for (const bucket of validBuckets) {
    for (const [habitId, record] of Object.entries(bucket.habits)) {
      let map = entriesByHabitId.get(habitId);
      if (!map) {
        map = new Map<string, HabitDateEntryInput>();
        entriesByHabitId.set(habitId, map);
      }
      for (const entry of record.entries) {
        map.set(`${bucket.month}-${pad2(entry.day)}`, {
          completed: entry.completed,
          value: entry.value,
        });
      }
    }
  }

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
