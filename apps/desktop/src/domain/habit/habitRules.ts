import type {
  HabitDayEntry,
  HabitDefinition,
  HabitMonthlyBucket,
  HabitMonthlyStats,
  HabitPeriodProgress,
  HabitRecurrence,
  HabitStreakUnit,
} from '@cadenze/shared';

export interface HabitLogInput {
  completed?: boolean;
  value?: number;
}

export interface HabitDateEntryInput {
  completed: boolean;
  value: number;
}

export interface HabitPeriodBounds {
  periodKey: string;
  periodStart: string;
  periodEnd: string;
  streakUnit: HabitStreakUnit;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function addDaysUtc(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function getMondayOfWeekUtc(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  const offsetFromMonday = (dt.getUTCDay() + 6) % 7;
  return addDaysUtc(dateKey, -offsetFromMonday);
}

/**
 * Devuelve la clave ISO `YYYY-Www` usando la regla del jueves para transiciones de anio.
 */
export function getIsoWeekKeyUtc(dateKey: string): string {
  const monday = getMondayOfWeekUtc(dateKey);
  const thursdayKey = addDaysUtc(monday, 3);
  const [ty, tm, td] = thursdayKey.split('-').map(Number);
  const thursday = new Date(Date.UTC(ty ?? 2026, (tm ?? 1) - 1, td ?? 1));
  const jan4 = new Date(Date.UTC(ty ?? 2026, 0, 4));
  const jan4MondayOffset = (jan4.getUTCDay() + 6) % 7;
  const week1Monday = new Date(jan4.getTime() - jan4MondayOffset * 86_400_000);
  const diffDays = Math.round((thursday.getTime() - week1Monday.getTime()) / 86_400_000);
  const weekNum = Math.floor(diffDays / 7) + 1;
  return `${ty}-W${pad2(weekNum)}`;
}

export function getPeriodBoundsUtc(
  recurrence: HabitRecurrence,
  date: string,
): HabitPeriodBounds {
  if (recurrence === 'DAILY') {
    return {
      periodKey: date,
      periodStart: date,
      periodEnd: date,
      streakUnit: 'd',
    };
  }

  if (recurrence === 'WEEKLY') {
    const monday = getMondayOfWeekUtc(date);
    return {
      periodKey: getIsoWeekKeyUtc(date),
      periodStart: monday,
      periodEnd: addDaysUtc(monday, 6),
      streakUnit: 'w',
    };
  }

  const month = date.slice(0, 7);
  const days = getDaysInMonth(month);
  return {
    periodKey: month,
    periodStart: `${month}-01`,
    periodEnd: `${month}-${pad2(days)}`,
    streakUnit: 'm',
  };
}

export function stepPeriodStartUtc(
  recurrence: HabitRecurrence,
  periodStart: string,
  deltaPeriods: number,
): string {
  if (recurrence === 'DAILY') {
    return addDaysUtc(periodStart, deltaPeriods);
  }
  if (recurrence === 'WEEKLY') {
    return addDaysUtc(periodStart, deltaPeriods * 7);
  }
  const [y, m] = periodStart.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1 + deltaPeriods, 1));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-01`;
}

export function computeHabitPeriodProgress(
  habit: HabitDefinition,
  entriesByDate: ReadonlyMap<string, HabitDateEntryInput>,
  date: string,
): HabitPeriodProgress {
  const bounds = getPeriodBoundsUtc(habit.recurrence, date);
  let cursor = bounds.periodStart;

  if (habit.modality === 'BOOLEAN') {
    let completedCount = 0;
    let completedOnDate: string | null = null;
    while (cursor <= bounds.periodEnd) {
      const entry = entriesByDate.get(cursor);
      if (entry?.completed) {
        completedCount += 1;
        completedOnDate = cursor;
      }
      cursor = addDaysUtc(cursor, 1);
    }
    return {
      ...bounds,
      currentValue: completedCount,
      targetValue: 1,
      completed: completedCount > 0,
      completedOnDate,
    };
  }

  let sum = 0;
  let lastPositiveDate: string | null = null;
  while (cursor <= bounds.periodEnd) {
    const entry = entriesByDate.get(cursor);
    if (entry && entry.value > 0) {
      sum += entry.value;
      lastPositiveDate = cursor;
    }
    cursor = addDaysUtc(cursor, 1);
  }
  const completed = sum >= habit.targetThreshold;
  return {
    ...bounds,
    currentValue: sum,
    targetValue: habit.targetThreshold,
    completed,
    completedOnDate: completed ? lastPositiveDate : null,
  };
}

/**
 * Calcula rachas reales por periodo (`DAILY` -> dias, `WEEKLY` -> semanas ISO,
 * `MONTHLY` -> meses) con periodo de gracia si el periodo actual aun no termina.
 */
export function computeHabitPeriodStreaks(
  habit: HabitDefinition,
  entriesByDate: ReadonlyMap<string, HabitDateEntryInput>,
  today: string,
): { currentStreak: number; maxStreak: number } {
  const grouped = new Map<string, { anyCompleted: boolean; sum: number }>();

  for (const [date, entry] of entriesByDate.entries()) {
    if (date > today) continue;
    const { periodStart } = getPeriodBoundsUtc(habit.recurrence, date);
    const acc = grouped.get(periodStart) ?? { anyCompleted: false, sum: 0 };
    if (entry.completed) acc.anyCompleted = true;
    acc.sum += entry.value;
    grouped.set(periodStart, acc);
  }

  const completedStarts = new Set<string>();
  for (const [periodStart, acc] of grouped.entries()) {
    const done =
      habit.modality === 'BOOLEAN'
        ? acc.anyCompleted
        : acc.sum >= habit.targetThreshold;
    if (done) {
      completedStarts.add(periodStart);
    }
  }

  const sortedStarts = Array.from(completedStarts).sort((a, b) => a.localeCompare(b));
  let maxStreak = 0;
  let running = 0;
  let prevStart: string | null = null;

  for (const start of sortedStarts) {
    if (prevStart !== null && stepPeriodStartUtc(habit.recurrence, prevStart, 1) === start) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > maxStreak) {
      maxStreak = running;
    }
    prevStart = start;
  }

  let currentStreak = 0;
  let cursor = getPeriodBoundsUtc(habit.recurrence, today).periodStart;
  if (!completedStarts.has(cursor)) {
    const previous = stepPeriodStartUtc(habit.recurrence, cursor, -1);
    if (completedStarts.has(previous)) {
      cursor = previous;
    }
  }
  while (completedStarts.has(cursor)) {
    currentStreak += 1;
    cursor = stepPeriodStartUtc(habit.recurrence, cursor, -1);
  }

  return { currentStreak, maxStreak };
}

export function computeHabitPeriodConsistency(
  habit: HabitDefinition,
  entriesByDate: ReadonlyMap<string, HabitDateEntryInput>,
  today: string,
  windowDays = 30,
): number {
  const windowStart = addDaysUtc(today, -(windowDays - 1));

  if (habit.recurrence === 'DAILY') {
    let completed = 0;
    for (const [date, entry] of entriesByDate.entries()) {
      if (date >= windowStart && date <= today && entry.completed) {
        completed += 1;
      }
    }
    return Math.min(100, Math.round((completed / Math.max(1, windowDays)) * 1000) / 10);
  }

  if (habit.recurrence === 'WEEKLY') {
    const weekStarts = new Set<string>();
    let cursor = getPeriodBoundsUtc('WEEKLY', windowStart).periodStart;
    const todayStart = getPeriodBoundsUtc('WEEKLY', today).periodStart;
    while (cursor <= todayStart) {
      weekStarts.add(cursor);
      cursor = stepPeriodStartUtc('WEEKLY', cursor, 1);
    }

    let completedWeeks = 0;
    for (const start of weekStarts) {
      if (computeHabitPeriodProgress(habit, entriesByDate, start).completed) {
        completedWeeks += 1;
      }
    }
    return Math.min(
      100,
      Math.round((completedWeeks / Math.max(1, weekStarts.size)) * 1000) / 10,
    );
  }

  const currentMonthProgress = computeHabitPeriodProgress(habit, entriesByDate, today);
  return Math.min(
    100,
    Math.round(
      (currentMonthProgress.currentValue / Math.max(1, currentMonthProgress.targetValue)) * 1000,
    ) / 10,
  );
}

export function clearHabitEntriesInRange(
  bucket: HabitMonthlyBucket,
  habit: HabitDefinition,
  startDate: string,
  endDate: string,
  today: string,
): HabitMonthlyBucket {
  const existingRecord = bucket.habits[habit.id];
  if (!existingRecord) {
    return bucket;
  }

  const nextEntries = existingRecord.entries.map((entry) => {
    const dateKey = `${bucket.month}-${pad2(entry.day)}`;
    if (dateKey >= startDate && dateKey <= endDate) {
      return { day: entry.day, completed: false, value: 0 };
    }
    return entry;
  });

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
