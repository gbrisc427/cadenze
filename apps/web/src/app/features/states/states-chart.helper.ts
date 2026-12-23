import type {
  StateAnalyticsPoint,
  StateChartRange,
  StateDayItem,
  StateGlobalChartFilter,
  StateMonthlyStats,
  StateSortMode,
} from '@cadenze/shared';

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
 * Resolves the effective chart range for a state card given the global filter.
 */
export function resolveEffectiveStateChartRange(
  globalFilter: StateGlobalChartFilter,
  stateRange: StateChartRange | undefined,
): StateChartRange {
  if (globalFilter === 'CUSTOM') {
    return stateRange ?? 'MONTH';
  }
  return globalFilter;
}

/**
 * Filters state points to the calendar WEEK, MONTH, or YEAR containing `referenceDate`,
 * never exceeding `todayDate`. Preserves `null` entries so the line chart breaks strictly.
 */
export function filterStatePointsForPeriod(
  points: ReadonlyArray<StateAnalyticsPoint>,
  range: StateChartRange,
  referenceDate: string,
  todayDate: string,
): StateAnalyticsPoint[] {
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

  return points
    .filter((pt) => pt.date >= startDate && pt.date <= endDate)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Computes average, min, and max for a period while strictly ignoring `null`
 * (voluntary omission) and treating `0` as a real numeric measurement.
 */
export function computeStatePeriodStats(
  points: ReadonlyArray<StateAnalyticsPoint>,
  decimalPlaces = 0,
): StateMonthlyStats {
  const validValues = points
    .map((pt) => pt.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  if (validValues.length === 0) {
    return {
      recordedDays: 0,
      average: null,
      min: null,
      max: null,
    };
  }

  const places = Math.max(0, Math.min(4, decimalPlaces));
  const valueFactor = 10 ** places;
  const avgFactor = 10 ** Math.max(1, places);

  const sum = validValues.reduce((acc, v) => acc + v, 0);
  const min = Math.min(...validValues);
  const max = Math.max(...validValues);

  return {
    recordedDays: validValues.length,
    average: Math.round((sum / validValues.length) * avgFactor) / avgFactor,
    min: Math.round(min * valueFactor) / valueFactor,
    max: Math.round(max * valueFactor) / valueFactor,
  };
}

/**
 * Computes recording coverage % (0..100) for a state over the active period
 * (`WEEK` / `MONTH` / `YEAR`) capped at `todayDate`. Strictly ignores `null`
 * (omission) and treats `0` as a real recorded value.
 */
export function computeStatePeriodCoverage(
  points: ReadonlyArray<StateAnalyticsPoint>,
  range: StateChartRange,
  referenceDate: string,
  todayDate: string,
): number {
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
  if (endDate < startDate) return 0;

  let elapsedDays = 0;
  let cursor = startDate;
  while (cursor <= endDate) {
    elapsedDays += 1;
    cursor = addDaysUtc(cursor, 1);
  }

  const recordedDates = new Set<string>();
  for (const pt of points) {
    if (pt.date >= startDate && pt.date <= endDate && pt.value !== null && Number.isFinite(pt.value)) {
      recordedDates.add(pt.date);
    }
  }

  return Math.min(100, Math.round((recordedDates.size / Math.max(1, elapsedDays)) * 100));
}

/**
 * Sorts state day items by coverage (highest/lowest), period average (highest/lowest,
 * keeping `null` at the bottom and ranking `0` as a real value), or custom order.
 */
export function sortStateItems(
  items: ReadonlyArray<StateDayItem>,
  sortMode: StateSortMode,
  customOrder: ReadonlyArray<string>,
  coverageById: ReadonlyMap<string, number>,
  averageById: ReadonlyMap<string, number | null> = new Map(),
): StateDayItem[] {
  const orderIndex = new Map<string, number>();
  customOrder.forEach((id, idx) => orderIndex.set(id, idx));
  const rank = (id: string): number => orderIndex.get(id) ?? Number.MAX_SAFE_INTEGER;

  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      if (sortMode === 'CUSTOM') {
        const diff = rank(a.item.state.id) - rank(b.item.state.id);
        return diff !== 0 ? diff : a.idx - b.idx;
      }

      if (sortMode === 'AVG_DESC' || sortMode === 'AVG_ASC') {
        const avgA = averageById.get(a.item.state.id) ?? null;
        const avgB = averageById.get(b.item.state.id) ?? null;
        if (avgA === null && avgB !== null) return 1;
        if (avgA !== null && avgB === null) return -1;
        if (avgA !== null && avgB !== null) {
          const avgDiff = sortMode === 'AVG_DESC' ? avgB - avgA : avgA - avgB;
          if (avgDiff !== 0) return avgDiff;
        }
        const rankDiff = rank(a.item.state.id) - rank(b.item.state.id);
        if (rankDiff !== 0) return rankDiff;
        return a.item.state.name.localeCompare(b.item.state.name);
      }

      const covA = coverageById.get(a.item.state.id) ?? 0;
      const covB = coverageById.get(b.item.state.id) ?? 0;
      const covDiff = sortMode === 'COVERAGE_DESC' ? covB - covA : covA - covB;
      if (covDiff !== 0) return covDiff;

      const rankDiff = rank(a.item.state.id) - rank(b.item.state.id);
      if (rankDiff !== 0) return rankDiff;

      return a.item.state.name.localeCompare(b.item.state.name);
    })
    .map((entry) => entry.item);
}

/**
 * Reorders `draggedId` to `targetId`'s position within active state IDs.
 */
export function reorderStateIds(
  allActiveIds: ReadonlyArray<string>,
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
  const fromIdx = baseOrder.indexOf(draggedId);
  const toIdx = baseOrder.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return baseOrder;

  const [moved] = baseOrder.splice(fromIdx, 1);
  baseOrder.splice(toIdx, 0, moved!);
  return baseOrder;
}
