import type {
  HabitAnalyticsSummary,
  HabitDayItem,
  HabitDefinition,
  HabitGlobalHeatmapFilter,
  HabitHeatmapRange,
  HabitRecurrence,
  HabitSortMode,
  HeatmapCell,
} from '@cadenze/shared';

const MONTHS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const WEEKDAYS_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const WEEKDAYS_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export type CollectiveHeatmapLevel = 0 | 1 | 2 | 3 | 4;

export interface CollectiveHeatmapCell {
  date: string;
  col: number;
  row: number;
  visible: boolean;
  completedCount: number;
  totalActive: number;
  percent: number;
  level: CollectiveHeatmapLevel;
}

export interface CollectiveMonthLabel {
  label: string;
  col: number;
}

export interface CollectiveHeatmapData {
  startDate: string;
  endDate: string;
  cells: CollectiveHeatmapCell[];
  monthLabels: CollectiveMonthLabel[];
}

export interface MiniHeatmapCell {
  date: string;
  completed: boolean;
  value: number;
  level: number;
  isFuture: boolean;
  isSelected: boolean;
  isLoggedDay: boolean;
  isPeriodCompleted: boolean;
  shortDay?: string;
  col?: number;
  row?: number;
}

export interface HabitMiniHeatmapData {
  range: HabitHeatmapRange;
  offsetBlanks: number;
  cells: MiniHeatmapCell[];
  totalCols: number;
}

export interface CollectiveComplianceStats {
  periodPercent: number;
  selectedDayPercent: number;
  selectedDayCompleted: number;
  totalActive: number;
}

export interface HabitPeriodMetrics {
  complianceRate: number;
  completedDays: number;
  expectedDays: number;
  average: number | null;
  min: number | null;
  max: number | null;
  recordedDays: number;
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

export function getDaysInMonthUtc(year: number, monthIndex1Based: number): number {
  return new Date(Date.UTC(year, monthIndex1Based, 0)).getUTCDate();
}

/**
 * Returns the Monday (ISO week start) of the week containing `dateKey`.
 */
export function getMondayOfWeekUtc(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  const offsetFromMonday = (dt.getUTCDay() + 6) % 7;
  return addDaysUtc(dateKey, -offsetFromMonday);
}

/**
 * Clamps a heatmap range to the allowed options for a given habit recurrence:
 * - DAILY: WEEK, MONTH, YEAR
 * - WEEKLY: MONTH, YEAR (WEEK is disabled)
 * - MONTHLY: YEAR only (WEEK and MONTH are disabled)
 */
export function clampHeatmapRangeForRecurrence(
  range: HabitHeatmapRange,
  recurrence: HabitRecurrence,
): HabitHeatmapRange {
  if (recurrence === 'MONTHLY') return 'YEAR';
  if (recurrence === 'WEEKLY') return range === 'WEEK' ? 'MONTH' : range;
  return range;
}

/**
 * Resolves the effective mini-heatmap range for a habit card given the global filter
 * and clamps it to the ranges allowed for the habit's recurrence.
 */
export function resolveEffectiveHeatmapRange(
  globalFilter: HabitGlobalHeatmapFilter,
  habitRange: HabitHeatmapRange | undefined,
  recurrence: HabitRecurrence = 'DAILY',
): HabitHeatmapRange {
  const raw = globalFilter === 'CUSTOM' ? (habitRange ?? 'WEEK') : globalFilter;
  return clampHeatmapRangeForRecurrence(raw, recurrence);
}

export function computeCollectiveLevel(percent: number): CollectiveHeatmapLevel {
  if (percent <= 0) return 0;
  if (percent <= 25) return 1;
  if (percent <= 50) return 2;
  if (percent <= 75) return 3;
  return 4;
}

export function collectiveLevelColor(level: CollectiveHeatmapLevel): string {
  switch (level) {
    case 0:
      return 'rgba(238, 227, 225, 0.06)';
    case 1:
      return 'color-mix(in srgb, var(--accent-color) 28%, var(--bg-primary))';
    case 2:
      return 'color-mix(in srgb, var(--accent-color) 52%, var(--bg-primary))';
    case 3:
      return 'color-mix(in srgb, var(--accent-color) 76%, var(--bg-primary))';
    case 4:
      return 'var(--accent-color)';
  }
}

export function individualLevelColor(level: number): string {
  switch (level) {
    case 0:
      return 'rgba(238, 227, 225, 0.06)';
    case 1:
      return 'var(--surface-aux)';
    case 2:
      return 'color-mix(in srgb, var(--accent-color) 55%, var(--surface-aux))';
    case 3:
      return 'color-mix(in srgb, var(--accent-color) 82%, var(--surface-aux))';
    default:
      return 'var(--accent-color)';
  }
}

/**
 * Maps a 0..100 compliance percentage to a text color following the exact same
 * 5-step coverage scale as the collective heatmap (translucent/muted at 0%,
 * never harsh white, up to `var(--accent-color)` at 76-100%).
 */
export function complianceTextColor(percent: number): string {
  const level = computeCollectiveLevel(percent);
  switch (level) {
    case 0:
      return 'rgba(238, 227, 225, 0.34)';
    case 1:
      return 'color-mix(in srgb, var(--accent-color) 42%, rgba(238, 227, 225, 0.32))';
    case 2:
      return 'color-mix(in srgb, var(--accent-color) 62%, rgba(238, 227, 225, 0.25))';
    case 3:
      return 'color-mix(in srgb, var(--accent-color) 82%, rgba(238, 227, 225, 0.12))';
    case 4:
      return 'var(--accent-color)';
  }
}

/**
 * Computes collective compliance for the summary panel:
 * - Option A (`periodPercent`): average daily % across visible days up to `selectedDate`.
 * - Option B (`selectedDayPercent`): % completed on `selectedDate`.
 */
export function computeCollectiveCompliance(
  heatmap: CollectiveHeatmapData,
  selectedDate: string,
): CollectiveComplianceStats {
  const relevantCells = heatmap.cells.filter((c) => c.visible && c.date <= selectedDate);
  const periodPercent =
    relevantCells.length === 0
      ? 0
      : Math.round(
          relevantCells.reduce((sum, c) => sum + c.percent, 0) / relevantCells.length,
        );

  const dayCell = heatmap.cells.find((c) => c.visible && c.date === selectedDate);
  const selectedDayPercent = dayCell?.percent ?? 0;
  const selectedDayCompleted = dayCell?.completedCount ?? 0;
  const totalActive = dayCell?.totalActive ?? relevantCells[0]?.totalActive ?? 0;

  return {
    periodPercent,
    selectedDayPercent,
    selectedDayCompleted,
    totalActive,
  };
}

function buildCompletedByDateMap(
  activeHabits: ReadonlyArray<HabitDefinition>,
  analyticsMap: ReadonlyMap<string, HabitAnalyticsSummary>,
  todayDate: string,
): Map<string, Set<string>> {
  const completedByDate = new Map<string, Set<string>>();

  const markCompleted = (date: string, habitId: string): void => {
    if (date > todayDate) return;
    let set = completedByDate.get(date);
    if (!set) {
      set = new Set<string>();
      completedByDate.set(date, set);
    }
    set.add(habitId);
  };

  for (const habit of activeHabits) {
    const summary = analyticsMap.get(habit.id);
    if (!summary) continue;

    const lookup = buildEntryLookup(summary);

    if (habit.recurrence === 'DAILY') {
      for (const cell of lookup.values()) {
        if (cell.completed) {
          markCompleted(cell.date, habit.id);
        }
      }
      continue;
    }

    if (habit.recurrence === 'WEEKLY') {
      const weeks = new Map<string, { anyCompleted: boolean; sum: number }>();
      for (const cell of lookup.values()) {
        if (cell.date > todayDate) continue;
        const monday = getMondayOfWeekUtc(cell.date);
        const acc = weeks.get(monday) ?? { anyCompleted: false, sum: 0 };
        if (cell.completed) acc.anyCompleted = true;
        acc.sum += cell.value;
        weeks.set(monday, acc);
      }

      for (const [monday, acc] of weeks.entries()) {
        const done =
          habit.modality === 'BOOLEAN'
            ? acc.anyCompleted
            : acc.sum >= habit.targetThreshold;
        if (!done) continue;
        const sunday = addDaysUtc(monday, 6);
        const end = sunday > todayDate ? todayDate : sunday;
        let cursor = monday;
        while (cursor <= end) {
          markCompleted(cursor, habit.id);
          cursor = addDaysUtc(cursor, 1);
        }
      }
      continue;
    }

    // MONTHLY: mark all elapsed days of any completed month
    const months = new Map<string, { anyCompleted: boolean; sum: number }>();
    for (const cell of lookup.values()) {
      if (cell.date > todayDate) continue;
      const monthKey = cell.date.slice(0, 7);
      const acc = months.get(monthKey) ?? { anyCompleted: false, sum: 0 };
      if (cell.completed) acc.anyCompleted = true;
      acc.sum += cell.value;
      months.set(monthKey, acc);
    }

    for (const [monthKey, acc] of months.entries()) {
      const done =
        habit.modality === 'BOOLEAN'
          ? acc.anyCompleted
          : acc.sum >= habit.targetThreshold;
      if (!done) continue;
      const year = Number(monthKey.slice(0, 4)) || 2026;
      const month = Number(monthKey.slice(5, 7)) || 1;
      const monthEnd = `${monthKey}-${pad2(getDaysInMonthUtc(year, month))}`;
      const end = monthEnd > todayDate ? todayDate : monthEnd;
      let cursor = `${monthKey}-01`;
      while (cursor <= end) {
        markCompleted(cursor, habit.id);
        cursor = addDaysUtc(cursor, 1);
      }
    }
  }

  return completedByDate;
}

/**
 * Builds the fixed 1-year (365-slot, 53x7) collective heatmap across all active habits.
 * First square is the earliest date across active habits' creation dates and real logged
 * entries (clamped to the last 365 days), and any day after `todayDate` is marked invisible.
 */
export function buildCollectiveHeatmap(
  habits: ReadonlyArray<HabitDefinition>,
  analyticsMap: ReadonlyMap<string, HabitAnalyticsSummary>,
  todayDate: string,
  language: 'es' | 'en',
): CollectiveHeatmapData {
  const activeHabits = habits.filter((h) => !h.archived);
  const totalActive = activeHabits.length;

  let earliestDate = todayDate;
  for (const habit of activeHabits) {
    const createdDate = habit.createdAt.slice(0, 10);
    if (createdDate < earliestDate) {
      earliestDate = createdDate;
    }
    const summary = analyticsMap.get(habit.id);
    for (const entry of summary?.allEntries ?? []) {
      if ((entry.completed || entry.value > 0) && entry.date < earliestDate) {
        earliestDate = entry.date;
      }
    }
  }
  if (earliestDate > todayDate) {
    earliestDate = todayDate;
  }

  const minWindowStart = addDaysUtc(todayDate, -364);
  const gridStart = earliestDate < minWindowStart ? minWindowStart : earliestDate;
  const gridEnd = addDaysUtc(gridStart, 364);

  const completedByDate = buildCompletedByDateMap(activeHabits, analyticsMap, todayDate);
  const monthNames = language === 'en' ? MONTHS_EN : MONTHS_ES;
  const monthLabels: CollectiveMonthLabel[] = [];
  let lastMonth = '';
  let lastLabelCol = -99;

  const cells: CollectiveHeatmapCell[] = [];
  for (let offset = 0; offset < 365; offset += 1) {
    const date = addDaysUtc(gridStart, offset);
    const col = Math.floor(offset / 7);
    const row = offset % 7;
    const visible = date <= todayDate;

    if (!visible) {
      cells.push({
        date,
        col,
        row,
        visible: false,
        completedCount: 0,
        totalActive,
        percent: 0,
        level: 0,
      });
      continue;
    }

    const completedCount = completedByDate.get(date)?.size ?? 0;
    const percent = totalActive > 0 ? Math.round((completedCount / totalActive) * 100) : 0;
    const level = computeCollectiveLevel(percent);

    const monthKey = date.slice(0, 7);
    if (monthKey !== lastMonth) {
      lastMonth = monthKey;
      if (col - lastLabelCol >= 3) {
        const monthIdx = Math.max(0, Math.min(11, Number(date.slice(5, 7)) - 1));
        monthLabels.push({ label: monthNames[monthIdx]!, col });
        lastLabelCol = col;
      }
    }

    cells.push({
      date,
      col,
      row,
      visible: true,
      completedCount,
      totalActive,
      percent,
      level,
    });
  }

  return {
    startDate: gridStart,
    endDate: gridEnd,
    cells,
    monthLabels,
  };
}

/**
 * Computes consecutive days where 100% of active habits were completed.
 * Keeps the streak alive if today isn't at 100% yet but yesterday was.
 */
export function computeCollectiveStreak(
  habits: ReadonlyArray<HabitDefinition>,
  analyticsMap: ReadonlyMap<string, HabitAnalyticsSummary>,
  todayDate: string,
): number {
  const activeHabits = habits.filter((h) => !h.archived);
  const totalActive = activeHabits.length;
  if (totalActive === 0) return 0;

  const completedByDate = buildCompletedByDateMap(activeHabits, analyticsMap, todayDate);
  const isFullDay = (date: string): boolean => (completedByDate.get(date)?.size ?? 0) === totalActive;

  let cursor = todayDate;
  if (!isFullDay(cursor)) {
    const yesterday = addDaysUtc(todayDate, -1);
    if (!isFullDay(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (isFullDay(cursor)) {
    streak += 1;
    cursor = addDaysUtc(cursor, -1);
  }
  return streak;
}

function buildEntryLookup(summary: HabitAnalyticsSummary | null): Map<string, HeatmapCell> {
  const map = new Map<string, HeatmapCell>();
  if (!summary) return map;

  for (const cell of summary.annualHeatmap ?? []) {
    map.set(cell.date, cell);
  }
  for (const cell of summary.monthlyHeatmap ?? []) {
    map.set(cell.date, cell);
  }
  for (const cell of summary.allEntries ?? []) {
    map.set(cell.date, cell);
  }
  return map;
}

/**
 * Builds mini-heatmap cell data for an individual habit card in WEEK, MONTH, or YEAR mode.
 * When `habit` is WEEKLY or MONTHLY, ranges are clamped (`MONTH`/`YEAR` or `YEAR`),
 * completed periods fill every day cell of that ISO week or month, and `isLoggedDay`
 * flags the specific day(s) where an actual entry was logged.
 */
export function buildHabitMiniHeatmap(
  summary: HabitAnalyticsSummary | null,
  range: HabitHeatmapRange,
  referenceDate: string,
  todayDate: string,
  language: 'es' | 'en',
  habit?: HabitDefinition,
): HabitMiniHeatmapData {
  const effectiveRange = habit ? clampHeatmapRangeForRecurrence(range, habit.recurrence) : range;
  const lookup = buildEntryLookup(summary);
  const isPeriodHabit = Boolean(habit && habit.recurrence !== 'DAILY');
  const periodTarget = habit ? (habit.modality === 'BOOLEAN' ? 1 : habit.targetThreshold) : 1;
  const periodCache = new Map<string, { completed: boolean; level: number }>();

  const isEntryLogged = (entry: HeatmapCell | undefined): boolean =>
    Boolean(entry && (entry.completed || entry.value > 0));

  const getPeriodStatus = (date: string): { completed: boolean; level: number } => {
    if (!habit || habit.recurrence === 'DAILY') {
      return { completed: false, level: 0 };
    }
    const isWeekly = habit.recurrence === 'WEEKLY';
    const key = isWeekly ? getMondayOfWeekUtc(date) : date.slice(0, 7);
    const cached = periodCache.get(key);
    if (cached) return cached;

    let startDate: string;
    let endDate: string;
    if (isWeekly) {
      startDate = key;
      endDate = addDaysUtc(key, 6);
    } else {
      const y = Number(key.slice(0, 4)) || 2026;
      const m = Number(key.slice(5, 7)) || 1;
      startDate = `${key}-01`;
      endDate = `${key}-${pad2(getDaysInMonthUtc(y, m))}`;
    }

    const agg = aggregateRangeForHabit(habit, lookup, startDate, endDate);
    const status = {
      completed: agg.completed,
      level: computeRatioLevel(agg.value, periodTarget, agg.completed),
    };
    periodCache.set(key, status);
    return status;
  };

  const buildCell = (
    date: string,
    extra: Partial<Pick<MiniHeatmapCell, 'shortDay' | 'col' | 'row'>> = {},
  ): MiniHeatmapCell => {
    const entry = lookup.get(date);
    const logged = isEntryLogged(entry);
    const isFuture = date > todayDate;
    const isSelected = date === referenceDate;

    if (!isPeriodHabit) {
      return {
        date,
        completed: entry?.completed ?? false,
        value: entry?.value ?? 0,
        level: entry?.level ?? 0,
        isFuture,
        isSelected,
        isLoggedDay: logged,
        isPeriodCompleted: false,
        ...extra,
      };
    }

    const period = getPeriodStatus(date);
    if (period.completed) {
      return {
        date,
        completed: true,
        value: entry?.value ?? 0,
        level: period.level,
        isFuture,
        isSelected,
        isLoggedDay: logged,
        isPeriodCompleted: true,
        ...extra,
      };
    }

    return {
      date,
      completed: entry?.completed ?? false,
      value: entry?.value ?? 0,
      level: logged ? computeRatioLevel(entry?.value ?? 0, periodTarget, entry?.completed ?? false) : 0,
      isFuture,
      isSelected,
      isLoggedDay: logged,
      isPeriodCompleted: false,
      ...extra,
    };
  };

  if (effectiveRange === 'WEEK') {
    const monday = getMondayOfWeekUtc(referenceDate);
    const weekdayLabels = language === 'en' ? WEEKDAYS_EN : WEEKDAYS_ES;
    const cells: MiniHeatmapCell[] = Array.from({ length: 7 }, (_, i) =>
      buildCell(addDaysUtc(monday, i), { shortDay: weekdayLabels[i] }),
    );
    return { range: effectiveRange, offsetBlanks: 0, cells, totalCols: 7 };
  }

  if (effectiveRange === 'MONTH') {
    const year = Number(referenceDate.slice(0, 4)) || 2026;
    const month = Number(referenceDate.slice(5, 7)) || 1;
    const monthPrefix = `${year}-${pad2(month)}`;
    const daysInMonth = getDaysInMonthUtc(year, month);
    const firstUtcDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const offsetBlanks = (firstUtcDay + 6) % 7;

    const cells: MiniHeatmapCell[] = Array.from({ length: daysInMonth }, (_, i) =>
      buildCell(`${monthPrefix}-${pad2(i + 1)}`),
    );

    return { range: effectiveRange, offsetBlanks, cells, totalCols: 7 };
  }

  // YEAR mode: Jan 1 .. Dec 31 of referenceDate's year
  const year = Number(referenceDate.slice(0, 4)) || 2026;
  const startDate = `${year}-01-01`;
  const endDate = `${year}-12-31`;
  const firstUtcDay = new Date(Date.UTC(year, 0, 1)).getUTCDay();
  const offset = (firstUtcDay + 6) % 7;

  const cells: MiniHeatmapCell[] = [];
  let cursor = startDate;
  let idx = 0;
  let maxCol = 0;

  while (cursor <= endDate) {
    const slot = idx + offset;
    const col = Math.floor(slot / 7);
    const row = slot % 7;
    if (col > maxCol) maxCol = col;

    cells.push(buildCell(cursor, { col, row }));

    cursor = addDaysUtc(cursor, 1);
    idx += 1;
  }

  return { range: effectiveRange, offsetBlanks: 0, cells, totalCols: maxCol + 1 };
}

function computeRatioLevel(value: number, target: number, completed: boolean): number {
  if (!completed && value <= 0) return 0;
  if (completed && target <= 1) return 4;
  const ratio = value / Math.max(1, target);
  if (ratio >= 1.25) return 4;
  if (ratio >= 1 || completed) return 3;
  if (ratio >= 0.5) return 2;
  return 1;
}

function aggregateRangeForHabit(
  habit: HabitDefinition,
  lookup: ReadonlyMap<string, HeatmapCell>,
  startDate: string,
  endDate: string,
): { value: number; completed: boolean } {
  let anyCompleted = false;
  let sum = 0;
  let cursor = startDate;
  while (cursor <= endDate) {
    const cell = lookup.get(cursor);
    if (cell?.completed) anyCompleted = true;
    sum += cell?.value ?? 0;
    cursor = addDaysUtc(cursor, 1);
  }
  if (habit.modality === 'BOOLEAN') {
    return { value: anyCompleted ? 1 : 0, completed: anyCompleted };
  }
  return { value: sum, completed: sum >= habit.targetThreshold };
}

function listIsoWeekMondaysInRange(startDate: string, endDate: string): string[] {
  const result: string[] = [];
  let cursor = getMondayOfWeekUtc(startDate);
  while (cursor <= endDate) {
    result.push(cursor);
    cursor = addDaysUtc(cursor, 7);
  }
  return result;
}

/**
 * Computes compliance % (respecting recurrence) and, for DISCRETE habits,
 * average/min/max across elapsed days (DAILY) or elapsed periods (WEEKLY/MONTHLY)
 * capped at `todayDate`.
 */
export function computeHabitPeriodMetrics(
  habit: HabitDefinition,
  summary: HabitAnalyticsSummary | null,
  range: HabitHeatmapRange,
  referenceDate: string,
  todayDate: string,
): HabitPeriodMetrics {
  const lookup = buildEntryLookup(summary);

  if (habit.recurrence === 'WEEKLY') {
    if (range === 'WEEK') {
      const monday = getMondayOfWeekUtc(referenceDate);
      const sunday = addDaysUtc(monday, 6);
      const end = sunday > todayDate ? todayDate : sunday;
      if (end < monday) {
        return { complianceRate: 0, completedDays: 0, expectedDays: 1, average: null, min: null, max: null, recordedDays: 0 };
      }
      const agg = aggregateRangeForHabit(habit, lookup, monday, end);
      const target = habit.modality === 'BOOLEAN' ? 1 : habit.targetThreshold;
      const complianceRate =
        habit.modality === 'BOOLEAN'
          ? agg.completed ? 100 : 0
          : Math.min(100, Math.round((agg.value / Math.max(1, target)) * 100));
      const dailyValues: number[] = [];
      let recordedDays = 0;
      let cursor = monday;
      while (cursor <= end) {
        const val = lookup.get(cursor)?.value ?? 0;
        if (val > 0) recordedDays += 1;
        dailyValues.push(val);
        cursor = addDaysUtc(cursor, 1);
      }
      const sum = dailyValues.reduce((a, b) => a + b, 0);
      return {
        complianceRate,
        completedDays: agg.completed ? 1 : 0,
        expectedDays: 1,
        average: dailyValues.length ? Math.round((sum / dailyValues.length) * 10) / 10 : null,
        min: dailyValues.length ? Math.min(...dailyValues) : null,
        max: dailyValues.length ? Math.max(...dailyValues) : null,
        recordedDays,
      };
    }

    const year = Number(referenceDate.slice(0, 4)) || 2026;
    const month = Number(referenceDate.slice(5, 7)) || 1;
    const rangeStart = range === 'MONTH' ? `${year}-${pad2(month)}-01` : `${year}-01-01`;
    const rangeEnd = range === 'MONTH' ? `${year}-${pad2(month)}-${pad2(getDaysInMonthUtc(year, month))}` : `${year}-12-31`;
    const effectiveEnd = rangeEnd > todayDate ? todayDate : rangeEnd;
    if (effectiveEnd < rangeStart) {
      return { complianceRate: 0, completedDays: 0, expectedDays: 0, average: null, min: null, max: null, recordedDays: 0 };
    }
    const mondays = listIsoWeekMondaysInRange(rangeStart, effectiveEnd);
    let completedWeeks = 0;
    const weekValues: number[] = [];
    let recordedWeeks = 0;
    for (const monday of mondays) {
      const sunday = addDaysUtc(monday, 6);
      const agg = aggregateRangeForHabit(habit, lookup, monday, sunday);
      if (agg.completed) completedWeeks += 1;
      if (agg.value > 0) recordedWeeks += 1;
      weekValues.push(agg.value);
    }
    const sum = weekValues.reduce((a, b) => a + b, 0);
    return {
      complianceRate: Math.min(100, Math.round((completedWeeks / Math.max(1, mondays.length)) * 100)),
      completedDays: completedWeeks,
      expectedDays: mondays.length,
      average: weekValues.length ? Math.round((sum / weekValues.length) * 10) / 10 : null,
      min: weekValues.length ? Math.min(...weekValues) : null,
      max: weekValues.length ? Math.max(...weekValues) : null,
      recordedDays: recordedWeeks,
    };
  }

  if (habit.recurrence === 'MONTHLY') {
    const year = Number(referenceDate.slice(0, 4)) || 2026;
    if (range === 'WEEK' || range === 'MONTH') {
      const month = Number(referenceDate.slice(5, 7)) || 1;
      const mStart = `${year}-${pad2(month)}-01`;
      const mEnd = `${year}-${pad2(month)}-${pad2(getDaysInMonthUtc(year, month))}`;
      const agg = aggregateRangeForHabit(habit, lookup, mStart, mEnd);
      const target = habit.modality === 'BOOLEAN' ? 1 : habit.targetThreshold;
      const complianceRate =
        habit.modality === 'BOOLEAN'
          ? agg.completed ? 100 : 0
          : Math.min(100, Math.round((agg.value / Math.max(1, target)) * 100));
      return {
        complianceRate,
        completedDays: agg.completed ? 1 : 0,
        expectedDays: 1,
        average: agg.value,
        min: agg.value,
        max: agg.value,
        recordedDays: agg.value > 0 ? 1 : 0,
      };
    }

    // YEAR view across elapsed months
    const currentYear = Number(todayDate.slice(0, 4)) || 2026;
    const maxMonth = year < currentYear ? 12 : year === currentYear ? Number(todayDate.slice(5, 7)) : 0;
    if (maxMonth <= 0) {
      return { complianceRate: 0, completedDays: 0, expectedDays: 0, average: null, min: null, max: null, recordedDays: 0 };
    }
    let completedMonths = 0;
    const monthValues: number[] = [];
    let recordedMonths = 0;
    for (let m = 1; m <= maxMonth; m += 1) {
      const mStart = `${year}-${pad2(m)}-01`;
      const mEnd = `${year}-${pad2(m)}-${pad2(getDaysInMonthUtc(year, m))}`;
      const agg = aggregateRangeForHabit(habit, lookup, mStart, mEnd);
      if (agg.completed) completedMonths += 1;
      if (agg.value > 0) recordedMonths += 1;
      monthValues.push(agg.value);
    }
    const sum = monthValues.reduce((a, b) => a + b, 0);
    return {
      complianceRate: Math.min(100, Math.round((completedMonths / Math.max(1, maxMonth)) * 100)),
      completedDays: completedMonths,
      expectedDays: maxMonth,
      average: Math.round((sum / maxMonth) * 10) / 10,
      min: Math.min(...monthValues),
      max: Math.max(...monthValues),
      recordedDays: recordedMonths,
    };
  }

  let startDate: string;
  let periodEnd: string;

  if (range === 'WEEK') {
    startDate = getMondayOfWeekUtc(referenceDate);
    periodEnd = addDaysUtc(startDate, 6);
  } else if (range === 'MONTH') {
    const year = Number(referenceDate.slice(0, 4)) || 2026;
    const month = Number(referenceDate.slice(5, 7)) || 1;
    startDate = `${year}-${pad2(month)}-01`;
    periodEnd = `${year}-${pad2(month)}-${pad2(getDaysInMonthUtc(year, month))}`;
  } else {
    const year = Number(referenceDate.slice(0, 4)) || 2026;
    startDate = `${year}-01-01`;
    periodEnd = `${year}-12-31`;
  }

  const endDate = periodEnd > todayDate ? todayDate : periodEnd;
  if (endDate < startDate) {
    return {
      complianceRate: 0,
      completedDays: 0,
      expectedDays: 0,
      average: null,
      min: null,
      max: null,
      recordedDays: 0,
    };
  }

  let elapsedDays = 0;
  let completedDays = 0;
  let recordedDays = 0;
  const periodValues: number[] = [];

  let cursor = startDate;
  while (cursor <= endDate) {
    elapsedDays += 1;
    const entry = lookup.get(cursor);
    if (entry?.completed) {
      completedDays += 1;
    }
    const dayValue = entry?.value ?? 0;
    if (dayValue > 0) {
      recordedDays += 1;
    }
    periodValues.push(dayValue);
    cursor = addDaysUtc(cursor, 1);
  }

  const expectedDays = elapsedDays;

  const complianceRate = Math.min(
    100,
    Math.round((completedDays / Math.max(1, expectedDays)) * 100),
  );

  if (periodValues.length === 0) {
    return {
      complianceRate,
      completedDays,
      expectedDays,
      average: null,
      min: null,
      max: null,
      recordedDays: 0,
    };
  }

  const sum = periodValues.reduce((acc, v) => acc + v, 0);
  const average = Math.round((sum / periodValues.length) * 10) / 10;
  const min = Math.min(...periodValues);
  const max = Math.max(...periodValues);

  return {
    complianceRate,
    completedDays,
    expectedDays,
    average,
    min,
    max,
    recordedDays,
  };
}

/**
 * Sorts habit day items according to the active sort mode:
 * - `COVERAGE_DESC`: highest compliance % first (stable tie-break by custom order then name)
 * - `COVERAGE_ASC`: lowest compliance % first (stable tie-break by custom order then name)
 * - `CUSTOM`: persisted drag-and-drop order (newly added habits appended at the end)
 */
export function sortHabitItems(
  items: ReadonlyArray<HabitDayItem>,
  sortMode: HabitSortMode,
  customOrder: ReadonlyArray<string>,
  complianceById: ReadonlyMap<string, number>,
): HabitDayItem[] {
  const orderIndex = new Map<string, number>();
  customOrder.forEach((id, idx) => orderIndex.set(id, idx));
  const rank = (id: string): number => orderIndex.get(id) ?? Number.MAX_SAFE_INTEGER;

  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      if (sortMode === 'CUSTOM') {
        const diff = rank(a.item.habit.id) - rank(b.item.habit.id);
        return diff !== 0 ? diff : a.idx - b.idx;
      }

      const covA = complianceById.get(a.item.habit.id) ?? 0;
      const covB = complianceById.get(b.item.habit.id) ?? 0;
      const covDiff = sortMode === 'COVERAGE_DESC' ? covB - covA : covA - covB;
      if (covDiff !== 0) return covDiff;

      const rankDiff = rank(a.item.habit.id) - rank(b.item.habit.id);
      if (rankDiff !== 0) return rankDiff;

      return a.item.habit.name.localeCompare(b.item.habit.name);
    })
    .map((entry) => entry.item);
}

/**
 * Reorders `draggedId` to `targetId`'s position within `visibleIds` while preserving
 * the relative positions of active habits hidden by a tab filter.
 */
export function reorderHabitIds(
  allActiveIds: ReadonlyArray<string>,
  visibleIds: ReadonlyArray<string>,
  fullCustomOrder: ReadonlyArray<string>,
  draggedId: string,
  targetId: string,
): string[] {
  const activeSet = new Set(allActiveIds);
  const seen = new Set<string>();
  const baseOrder: string[] = [];

  for (const id of fullCustomOrder) {
    if (activeSet.has(id) && !seen.has(id)) {
      baseOrder.push(id);
      seen.add(id);
    }
  }
  for (const id of allActiveIds) {
    if (!seen.has(id)) {
      baseOrder.push(id);
      seen.add(id);
    }
  }

  if (draggedId === targetId) return baseOrder;
  const fromIdx = visibleIds.indexOf(draggedId);
  const toIdx = visibleIds.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return baseOrder;

  const reorderedVisible = [...visibleIds];
  const [moved] = reorderedVisible.splice(fromIdx, 1);
  reorderedVisible.splice(toIdx, 0, moved!);

  const visibleSet = new Set(visibleIds);
  let visibleCursor = 0;
  return baseOrder.map((id) => {
    if (!visibleSet.has(id)) return id;
    const next = reorderedVisible[visibleCursor]!;
    visibleCursor += 1;
    return next;
  });
}
