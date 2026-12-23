import type {
  HabitAnalyticsSummary,
  HabitDayItem,
  HabitDefinition,
  HabitGlobalHeatmapFilter,
  HabitHeatmapRange,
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
 * Resolves the effective mini-heatmap range for a habit card given the global filter.
 */
export function resolveEffectiveHeatmapRange(
  globalFilter: HabitGlobalHeatmapFilter,
  habitRange: HabitHeatmapRange | undefined,
): HabitHeatmapRange {
  if (globalFilter === 'CUSTOM') {
    return habitRange ?? 'WEEK';
  }
  return globalFilter;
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
): Map<string, Set<string>> {
  const completedByDate = new Map<string, Set<string>>();

  const markCompleted = (date: string, habitId: string): void => {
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

    for (const cell of summary.allEntries ?? []) {
      if (cell.completed) {
        markCompleted(cell.date, habit.id);
      }
    }
    for (const cell of summary.monthlyHeatmap ?? []) {
      if (cell.completed) {
        markCompleted(cell.date, habit.id);
      }
    }
    for (const cell of summary.annualHeatmap ?? []) {
      if (cell.completed) {
        markCompleted(cell.date, habit.id);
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

  const completedByDate = buildCompletedByDateMap(activeHabits, analyticsMap);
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

  const completedByDate = buildCompletedByDateMap(activeHabits, analyticsMap);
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
 */
export function buildHabitMiniHeatmap(
  summary: HabitAnalyticsSummary | null,
  range: HabitHeatmapRange,
  referenceDate: string,
  todayDate: string,
  language: 'es' | 'en',
): HabitMiniHeatmapData {
  const lookup = buildEntryLookup(summary);

  if (range === 'WEEK') {
    const monday = getMondayOfWeekUtc(referenceDate);
    const weekdayLabels = language === 'en' ? WEEKDAYS_EN : WEEKDAYS_ES;
    const cells: MiniHeatmapCell[] = Array.from({ length: 7 }, (_, i) => {
      const date = addDaysUtc(monday, i);
      const entry = lookup.get(date);
      return {
        date,
        completed: entry?.completed ?? false,
        value: entry?.value ?? 0,
        level: entry?.level ?? 0,
        isFuture: date > todayDate,
        isSelected: date === referenceDate,
        shortDay: weekdayLabels[i],
      };
    });
    return { range, offsetBlanks: 0, cells, totalCols: 7 };
  }

  if (range === 'MONTH') {
    const year = Number(referenceDate.slice(0, 4)) || 2026;
    const month = Number(referenceDate.slice(5, 7)) || 1;
    const monthPrefix = `${year}-${pad2(month)}`;
    const daysInMonth = getDaysInMonthUtc(year, month);
    const firstUtcDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const offsetBlanks = (firstUtcDay + 6) % 7;

    const cells: MiniHeatmapCell[] = Array.from({ length: daysInMonth }, (_, i) => {
      const date = `${monthPrefix}-${pad2(i + 1)}`;
      const entry = lookup.get(date);
      return {
        date,
        completed: entry?.completed ?? false,
        value: entry?.value ?? 0,
        level: entry?.level ?? 0,
        isFuture: date > todayDate,
        isSelected: date === referenceDate,
      };
    });

    return { range, offsetBlanks, cells, totalCols: 7 };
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
    const entry = lookup.get(cursor);

    cells.push({
      date: cursor,
      completed: entry?.completed ?? false,
      value: entry?.value ?? 0,
      level: entry?.level ?? 0,
      isFuture: cursor > todayDate,
      isSelected: cursor === referenceDate,
      col,
      row,
    });

    cursor = addDaysUtc(cursor, 1);
    idx += 1;
  }

  return { range, offsetBlanks: 0, cells, totalCols: maxCol + 1 };
}

/**
 * Computes compliance % (respecting recurrence) and, for DISCRETE habits,
 * average/min/max across all elapsed days in the active period (`WEEK` / `MONTH` / `YEAR`)
 * capped at `todayDate`, counting unrecorded days as `0`.
 */
export function computeHabitPeriodMetrics(
  habit: HabitDefinition,
  summary: HabitAnalyticsSummary | null,
  range: HabitHeatmapRange,
  referenceDate: string,
  todayDate: string,
): HabitPeriodMetrics {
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

  const lookup = buildEntryLookup(summary);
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

  let expectedDays: number;
  if (habit.recurrence === 'DAILY') {
    expectedDays = elapsedDays;
  } else if (habit.recurrence === 'WEEKLY') {
    expectedDays = Math.max(
      1,
      Math.min(elapsedDays, Math.ceil((habit.targetThreshold * elapsedDays) / 7)),
    );
  } else if (range === 'WEEK') {
    expectedDays = 1;
  } else if (range === 'MONTH') {
    expectedDays = Math.max(1, Math.min(elapsedDays, Math.round(habit.targetThreshold)));
  } else {
    expectedDays = Math.max(
      1,
      Math.min(elapsedDays, Math.round((habit.targetThreshold * elapsedDays) / 30)),
    );
  }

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
