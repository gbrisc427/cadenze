import {
  addDaysUtc,
  computeStateValueStats,
  getDaysInMonthUtc as sharedGetDaysInMonthUtc,
  getMondayOfWeekUtc,
  pad2,
  type StateAnalyticsPoint,
  type StateChartRange,
  type StateDayItem,
  type StateGlobalChartFilter,
  type StateMonthlyStats,
  type StateSortMode,
} from '@cadenze/shared';

export { addDaysUtc, getMondayOfWeekUtc };

export function getDaysInMonthUtc(year: number, monthIndex1Based: number): number {
  return sharedGetDaysInMonthUtc(year, monthIndex1Based - 1);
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
  const validValues = points.map((pt) =>
    pt.value !== null && Number.isFinite(pt.value) ? pt.value : null,
  );
  return computeStateValueStats(validValues, Math.max(0, Math.min(4, decimalPlaces)));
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
