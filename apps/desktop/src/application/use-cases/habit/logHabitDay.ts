import {
  HabitLogDayRequestSchema,
  type HabitDayLogsResult,
  type HabitLogDayRequest,
  type HabitMonthlyBucket,
} from '@cadenze/shared';
import {
  assertHabitDateNotFuture,
  upsertHabitBucketEntry,
} from '../../../domain/habit/habitRules';
import { getTodayDateKey } from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';
import { getHabitDayLogs } from './getHabitDayLogs';

export async function logHabitDay(
  rawRequest: HabitLogDayRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  now: Date = new Date(),
): Promise<HabitDayLogsResult> {
  const request = HabitLogDayRequestSchema.parse(rawRequest);
  const today = getTodayDateKey(now);
  assertHabitDateNotFuture(request.date, today);

  const vaultRoot = await requireActiveVault(appStatePort);
  const habits = await habitRepo.readHabits(vaultRoot);
  const habit = habits.find((item) => item.id === request.habitId);
  if (!habit) {
    throw new Error(`HABIT_NOT_FOUND: ${request.habitId}`);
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
  return getHabitDayLogs({ date: request.date }, appStatePort, habitRepo, now);
}
