import {
  addDaysUtc,
  computeStateValueStats,
  formatDateKeyUtc,
  type AnalyticsTimeRange,
  type HeatmapCell,
  type StateAnalyticsPoint,
} from '@cadenze/shared';

const RANGE_DAYS: Record<Exclude<AnalyticsTimeRange, 'all'>, number> = {
  '1d': 1,
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '180d': 180,
  '365d': 365,
};

export function getCutoffDateKey(range: AnalyticsTimeRange, now: Date = new Date()): string | null {
  if (range === 'all') {
    return null;
  }
  const days = RANGE_DAYS[range];
  return addDaysUtc(formatDateKeyUtc(now), -(days - 1));
}

export function filterHeatmapCellsByRange(
  cells: ReadonlyArray<HeatmapCell>,
  range: AnalyticsTimeRange,
  now: Date = new Date(),
): HeatmapCell[] {
  const cutoff = getCutoffDateKey(range, now);
  const today = formatDateKeyUtc(now);
  return cells.filter((cell) => {
    if (cell.date > today) return false;
    return cutoff === null || cell.date >= cutoff;
  });
}

export function filterStatePointsByRange(
  points: ReadonlyArray<StateAnalyticsPoint>,
  range: AnalyticsTimeRange,
  now: Date = new Date(),
): StateAnalyticsPoint[] {
  const cutoff = getCutoffDateKey(range, now);
  if (cutoff === null) {
    return [...points];
  }
  return points.filter((pt) => pt.date >= cutoff);
}

export function computeStateRangeStats(
  points: ReadonlyArray<StateAnalyticsPoint>,
  decimalPlaces = 0,
): { recordedDays: number; average: number | null; min: number | null; max: number | null } {
  return computeStateValueStats(
    points.map((p) => p.value),
    Math.max(0, Math.min(4, decimalPlaces)),
  );
}
