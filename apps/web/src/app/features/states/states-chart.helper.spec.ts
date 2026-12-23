import { describe, expect, it } from 'vitest';
import type { StateAnalyticsPoint } from '@cadenze/shared';
import {
  computeStatePeriodCoverage,
  computeStatePeriodStats,
  filterStatePointsForPeriod,
  reorderStateIds,
  resolveEffectiveStateChartRange,
  sortStateItems,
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

  it('computes state period coverage ignoring null and counting 0 as recorded', () => {
    // Week of Mon 2026-12-21..Wed 2026-12-23 -> 3 elapsed days
    const coverage = computeStatePeriodCoverage(
      [
        { date: '2026-12-21', value: 0 }, // valid recorded value
        { date: '2026-12-22', value: null }, // omission -> excluded
        { date: '2026-12-23', value: 7 }, // valid recorded value
      ],
      'WEEK',
      '2026-12-23',
      '2026-12-23',
    );
    expect(coverage).toBe(67);
  });

  it('sorts and reorders state items by coverage or custom order', () => {
    const makeItem = (id: string, name: string) => ({
      state: {
        id,
        name,
        minScale: 0,
        maxScale: 10,
        decimalPlaces: 0,
        chartRange: 'MONTH' as const,
        archived: false,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      entry: null,
      monthlyStats: { recordedDays: 0, average: null, min: null, max: null },
    });

    const items = [makeItem('a', 'Alpha'), makeItem('b', 'Beta'), makeItem('c', 'Gamma')];
    const coverage = new Map<string, number>([['a', 30], ['b', 100], ['c', 50]]);

    expect(sortStateItems(items, 'COVERAGE_DESC', [], coverage).map((i) => i.state.id)).toEqual(['b', 'c', 'a']);
    expect(sortStateItems(items, 'COVERAGE_ASC', [], coverage).map((i) => i.state.id)).toEqual(['a', 'c', 'b']);
    expect(sortStateItems(items, 'CUSTOM', ['c', 'a'], coverage).map((i) => i.state.id)).toEqual(['c', 'a', 'b']);

    const averages = new Map<string, number | null>([['a', 0], ['b', null], ['c', 6.5]]);
    expect(sortStateItems(items, 'AVG_DESC', [], coverage, averages).map((i) => i.state.id)).toEqual(['c', 'a', 'b']);
    expect(sortStateItems(items, 'AVG_ASC', [], coverage, averages).map((i) => i.state.id)).toEqual(['a', 'c', 'b']);

    expect(reorderStateIds(['a', 'b', 'c'], ['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a']);
    expect(reorderStateIds(['a', 'b', 'c'], ['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b']);
  });
});
