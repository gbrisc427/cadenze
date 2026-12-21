import {
  HabitDayLogsRequestSchema,
  type HabitDayItem,
  type HabitDayLogsRequest,
  type HabitDayLogsResult,
} from '@cadenze/shared';
import {
  computeMonthlyHabitStats,
  emptyHabitMonthlyStats,
} from '../../../domain/habit/habitRules';
import { getTodayDateKey } from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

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

  const [habits, bucket] = await Promise.all([
    habitRepo.readHabits(vaultRoot),
    habitRepo.readMonthlyBucket(vaultRoot, month),
  ]);

  const activeHabits = habits.filter((habit) => !habit.archived);
  const items: HabitDayItem[] = activeHabits.map((habit) => {
    const record = bucket?.habits[habit.id];
    const entries = record?.entries ?? [];
    const entry = entries.find((item) => item.day === day) ?? null;
    const monthlyStats =
      entries.length > 0
        ? computeMonthlyHabitStats(habit, entries, month, today)
        : emptyHabitMonthlyStats();

    return { habit, entry, monthlyStats };
  });

  return { date, month, items };
}
