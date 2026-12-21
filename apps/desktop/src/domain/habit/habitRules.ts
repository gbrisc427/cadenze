import type {
  HabitDayEntry,
  HabitDefinition,
  HabitMonthlyBucket,
  HabitMonthlyStats,
} from '@cadenze/shared';

export interface HabitLogInput {
  completed?: boolean;
  value?: number;
}

export function emptyHabitMonthlyStats(): HabitMonthlyStats {
  return {
    completedDays: 0,
    totalVolume: 0,
    adherenceRate: 0,
    currentStreak: 0,
    maxStreak: 0,
  };
}

/**
 * Bloquea cualquier registro de habitos en fechas futuras (`date > today`).
 */
export function assertHabitDateNotFuture(date: string, today: string): void {
  if (date > today) {
    throw new Error(`FUTURE_LOG_FORBIDDEN: ${date}`);
  }
}

export function normalizeHabitDayEntry(
  habit: HabitDefinition,
  day: number,
  input: HabitLogInput,
): HabitDayEntry {
  if (habit.modality === 'BOOLEAN') {
    const completed =
      input.completed !== undefined ? input.completed : (input.value ?? 0) > 0;
    return {
      day,
      completed,
      value: completed ? 1 : 0,
    };
  }

  const numericValue = Math.max(0, Math.floor(input.value ?? 0));
  const completed =
    habit.recurrence === 'DAILY'
      ? numericValue >= habit.targetThreshold
      : numericValue > 0;

  return {
    day,
    completed,
    value: numericValue,
  };
}

function getDaysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2026, m ?? 1, 0)).getUTCDate();
}

function computeExpectedDaysInMonth(
  habit: HabitDefinition,
  month: string,
  today: string,
): number {
  const daysInMonth = getDaysInMonth(month);
  const currentMonth = today.slice(0, 7);
  const elapsedDays =
    month === currentMonth ? Number(today.slice(8, 10)) : month < currentMonth ? daysInMonth : 0;

  if (elapsedDays <= 0) {
    return 0;
  }

  if (habit.recurrence === 'DAILY') {
    return elapsedDays;
  }

  if (habit.recurrence === 'WEEKLY') {
    return Math.max(1, Math.min(elapsedDays, Math.ceil((habit.targetThreshold * elapsedDays) / 7)));
  }

  return Math.max(1, Math.round(habit.targetThreshold));
}

function computeStreaks(
  completedDaySet: ReadonlySet<number>,
  maxDayToConsider: number,
): { currentStreak: number; maxStreak: number } {
  let maxStreak = 0;
  let running = 0;

  for (let d = 1; d <= maxDayToConsider; d += 1) {
    if (completedDaySet.has(d)) {
      running += 1;
      if (running > maxStreak) {
        maxStreak = running;
      }
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  let cursor = maxDayToConsider;
  // Allow streak to remain active if today isn't logged yet but yesterday was completed.
  if (cursor >= 1 && !completedDaySet.has(cursor) && completedDaySet.has(cursor - 1)) {
    cursor -= 1;
  }
  while (cursor >= 1 && completedDaySet.has(cursor)) {
    currentStreak += 1;
    cursor -= 1;
  }

  return { currentStreak, maxStreak };
}

export function computeMonthlyHabitStats(
  habit: HabitDefinition,
  entries: ReadonlyArray<HabitDayEntry>,
  month: string,
  today: string,
): HabitMonthlyStats {
  const completedDaySet = new Set<number>();
  let totalVolume = 0;

  for (const entry of entries) {
    totalVolume += entry.value;
    if (entry.completed) {
      completedDaySet.add(entry.day);
    }
  }

  const completedDays = completedDaySet.size;
  const expected = computeExpectedDaysInMonth(habit, month, today);
  const adherenceRate =
    expected <= 0
      ? completedDays > 0
        ? 100
        : 0
      : Math.min(100, Math.round((completedDays / expected) * 1000) / 10);

  const daysInMonth = getDaysInMonth(month);
  const currentMonth = today.slice(0, 7);
  const maxDayToConsider =
    month === currentMonth ? Number(today.slice(8, 10)) : month < currentMonth ? daysInMonth : 0;

  const { currentStreak, maxStreak } = computeStreaks(completedDaySet, maxDayToConsider);

  return {
    completedDays,
    totalVolume,
    adherenceRate,
    currentStreak,
    maxStreak,
  };
}

export function upsertHabitBucketEntry(
  bucket: HabitMonthlyBucket,
  habit: HabitDefinition,
  day: number,
  input: HabitLogInput,
  today: string,
): HabitMonthlyBucket {
  const existingRecord = bucket.habits[habit.id];
  const nextEntry = normalizeHabitDayEntry(habit, day, input);

  const filtered = (existingRecord?.entries ?? []).filter((entry) => entry.day !== day);
  const nextEntries = [...filtered, nextEntry].sort((a, b) => a.day - b.day);
  const nextStats = computeMonthlyHabitStats(habit, nextEntries, bucket.month, today);

  return {
    month: bucket.month,
    habits: {
      ...bucket.habits,
      [habit.id]: {
        entries: nextEntries,
        monthlyStats: nextStats,
      },
    },
  };
}
