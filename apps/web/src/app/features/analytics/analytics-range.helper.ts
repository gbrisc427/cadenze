import type {
  AnalyticsTimeRange,
  HeatmapCell,
  StateAnalyticsPoint,
} from '@cadenze/shared';

const RANGE_DAYS: Record<Exclude<AnalyticsTimeRange, 'all'>, number> = {
  '1d': 1,
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '180d': 180,
  '365d': 365,
};

function todayKeyUtc(now: Date = new Date()): string {
  const y = String(now.getUTCFullYear());
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCutoffDateKey(range: AnalyticsTimeRange, now: Date = new Date()): string | null {
  if (range === 'all') {
    return null;
  }
  const days = RANGE_DAYS[range];
  const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  dt.setUTCDate(dt.getUTCDate() - (days - 1));
  const y = String(dt.getUTCFullYear());
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function filterHeatmapCellsByRange(
  cells: ReadonlyArray<HeatmapCell>,
  range: AnalyticsTimeRange,
  now: Date = new Date(),
): HeatmapCell[] {
  const cutoff = getCutoffDateKey(range, now);
  const today = todayKeyUtc(now);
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
  const realValues = points
    .map((p) => p.value)
    .filter((v): v is number => v !== null);

  if (realValues.length === 0) {
    return { recordedDays: 0, average: null, min: null, max: null };
  }

  const avgFactor = 10 ** Math.max(1, Math.min(4, decimalPlaces));
  const valFactor = 10 ** Math.max(0, Math.min(4, decimalPlaces));
  const sum = realValues.reduce((acc, v) => acc + v, 0);

  return {
    recordedDays: realValues.length,
    average: Math.round((sum / realValues.length) * avgFactor) / avgFactor,
    min: Math.round(Math.min(...realValues) * valFactor) / valFactor,
    max: Math.round(Math.max(...realValues) * valFactor) / valFactor,
  };
}
