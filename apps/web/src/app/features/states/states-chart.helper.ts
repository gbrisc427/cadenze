import type {
  StateAnalyticsPoint,
  StateChartRange,
  StateGlobalChartFilter,
  StateMonthlyStats,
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
