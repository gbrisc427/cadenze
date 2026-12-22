import { describe, expect, it } from 'vitest';
import type { StateAnalyticsPoint } from '@cadenze/shared';
import {
  computeStatePeriodStats,
  filterStatePointsForPeriod,
  resolveEffectiveStateChartRange,
} from './states-chart.helper';

describe('states-chart.helper', () => {
  it('resolves global filter vs CUSTOM per-state range', () => {
    expect(resolveEffectiveStateChartRange('WEEK', 'YEAR')).toBe('WEEK');
    expect(resolveEffectiveStateChartRange('MONTH', 'WEEK')).toBe('MONTH');
    expect(resolveEffectiveStateChartRange('YEAR', 'MONTH')).toBe('YEAR');
    expect(resolveEffectiveStateChartRange('CUSTOM', 'YEAR')).toBe('YEAR');
    expect(resolveEffectiveStateChartRange('CUSTOM', undefined)).toBe('MONTH');
  });

  it('filters points by WEEK, MONTH, and YEAR capped at todayDate', () => {
    const points: StateAnalyticsPoint[] = [
      { date: '2025-12-31', value: 2 },
      { date: '2026-03-10', value: 5 },
      { date: '2026-12-01', value: 6 },
      { date: '2026-12-21', value: 7 }, // Monday
      { date: '2026-12-22', value: 8 }, // Tuesday (today)
      { date: '2026-12-23', value: 9 }, // Future -> excluded
    ];

    const week = filterStatePointsForPeriod(points, 'WEEK', '2026-12-22', '2026-12-22');
    expect(week.map((p) => p.date)).toEqual(['2026-12-21', '2026-12-22']);

    const month = filterStatePointsForPeriod(points, 'MONTH', '2026-12-22', '2026-12-22');
    expect(month.map((p) => p.date)).toEqual(['2026-12-01', '2026-12-21', '2026-12-22']);

    const year = filterStatePointsForPeriod(points, 'YEAR', '2026-12-22', '2026-12-22');
    expect(year.map((p) => p.date)).toEqual(['2026-03-10', '2026-12-01', '2026-12-21', '2026-12-22']);
  });

  it('computes average/min/max strictly ignoring null while preserving 0', () => {
    const stats = computeStatePeriodStats([
      { date: '2026-12-19', value: 4 },
      { date: '2026-12-20', value: 0 },
      { date: '2026-12-21', value: null },
    ]);
    expect(stats).toEqual({
      recordedDays: 2,
      average: 2,
      min: 0,
      max: 4,
    });

    const empty = computeStatePeriodStats([{ date: '2026-12-21', value: null }]);
    expect(empty).toEqual({
      recordedDays: 0,
      average: null,
      min: null,
      max: null,
    });
  });
});
