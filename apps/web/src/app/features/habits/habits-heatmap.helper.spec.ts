import { describe, expect, it } from 'vitest';
import type { HabitAnalyticsSummary, HabitDefinition, HeatmapCell } from '@cadenze/shared';
import {
  buildCollectiveHeatmap,
  buildHabitMiniHeatmap,
  clampHeatmapRangeForRecurrence,
  complianceTextColor,
  computeCollectiveCompliance,
  computeCollectiveLevel,
  computeCollectiveStreak,
  computeHabitPeriodMetrics,
  reorderHabitIds,
  resolveEffectiveHeatmapRange,
  sortHabitItems,
} from './habits-heatmap.helper';

function makeHabit(id: string, createdAt: string, overrides: Partial<HabitDefinition> = {}): HabitDefinition {
  return {
    id,
    name: `Habit ${id}`,
    modality: 'BOOLEAN',
    recurrence: 'DAILY',
    targetThreshold: 1,
    heatmapRange: 'WEEK',
    archived: false,
    createdAt,
    ...overrides,
  };
}

function makeSummary(habit: HabitDefinition, completedDates: string[]): HabitAnalyticsSummary {
  const allEntries: HeatmapCell[] = completedDates.map((date) => ({
    date,
    completed: true,
    value: 1,
    level: 4,
  }));
  return {
    habit,
    currentStreak: 0,
    maxStreak: 0,
    totalCompletedDays: completedDates.length,
    consistencyRate: 0,
    monthlyHeatmap: [],
    annualHeatmap: [],
    allEntries,
  };
}

describe('habits-heatmap.helper', () => {
  it('shows only 1 visible cell when the only active habit was created today', () => {
    const today = '2026-12-22';
    const habit = makeHabit('h1', '2026-12-22T09:00:00.000Z');
    const data = buildCollectiveHeatmap([habit], new Map(), today, 'es');

    expect(data.cells).toHaveLength(365);
    const visible = data.cells.filter((c) => c.visible);
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date: today, col: 0, row: 0, completedCount: 0, totalActive: 1, percent: 0, level: 0 });
    expect(data.cells.filter((c) => !c.visible)).toHaveLength(364);
  });

  it('uses earliest active habit createdAt and ignores archived habits', () => {
    const today = '2026-12-22';
    const archivedOld = makeHabit('h-old', '2026-01-01T00:00:00.000Z', { archived: true });
    const activeMid = makeHabit('h-mid', '2026-12-19T10:00:00.000Z');
    const activeNew = makeHabit('h-new', '2026-12-21T10:00:00.000Z');

    const data = buildCollectiveHeatmap([archivedOld, activeMid, activeNew], new Map(), today, 'es');
    expect(data.startDate).toBe('2026-12-19');
    expect(data.cells.filter((c) => c.visible)).toHaveLength(4);
  });

  it('starts from the earliest retroactive logged entry even if the active habit was created today', () => {
    const today = '2026-12-22';
    const habit = makeHabit('h1', '2026-12-22T09:00:00.000Z');
    const map = new Map<string, HabitAnalyticsSummary>([
      [habit.id, makeSummary(habit, ['2026-12-15'])],
    ]);

    const data = buildCollectiveHeatmap([habit], map, today, 'es');
    expect(data.startDate).toBe('2026-12-15');
    expect(data.cells.filter((c) => c.visible)).toHaveLength(8);
  });

  it('quantizes completion percentages into 5 levels (0..4)', () => {
    expect(computeCollectiveLevel(0)).toBe(0);
    expect(computeCollectiveLevel(25)).toBe(1);
    expect(computeCollectiveLevel(50)).toBe(2);
    expect(computeCollectiveLevel(75)).toBe(3);
    expect(computeCollectiveLevel(100)).toBe(4);
  });

  it('computes strict 100% collective streak with grace day for today', () => {
    const today = '2026-12-22';
    const h1 = makeHabit('h1', '2026-12-01T00:00:00.000Z');
    const h2 = makeHabit('h2', '2026-12-01T00:00:00.000Z');

    const map = new Map<string, HabitAnalyticsSummary>([
      [h1.id, makeSummary(h1, ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22'])],
      [h2.id, makeSummary(h2, ['2026-12-19', '2026-12-20', '2026-12-21'])], // today incomplete -> grace day
    ]);

    expect(computeCollectiveStreak([h1, h2], map, today)).toBe(3);

    // If yesterday wasn't 100% and today isn't 100%, streak is 0
    const brokenMap = new Map<string, HabitAnalyticsSummary>([
      [h1.id, makeSummary(h1, ['2026-12-20', '2026-12-21'])],
      [h2.id, makeSummary(h2, ['2026-12-20'])],
    ]);
    expect(computeCollectiveStreak([h1, h2], brokenMap, today)).toBe(0);
  });

  it('resolves global vs custom heatmap range', () => {
    expect(resolveEffectiveHeatmapRange('WEEK', 'YEAR')).toBe('WEEK');
    expect(resolveEffectiveHeatmapRange('MONTH', 'WEEK')).toBe('MONTH');
    expect(resolveEffectiveHeatmapRange('YEAR', 'MONTH')).toBe('YEAR');
    expect(resolveEffectiveHeatmapRange('CUSTOM', 'YEAR')).toBe('YEAR');
    expect(resolveEffectiveHeatmapRange('CUSTOM', undefined)).toBe('WEEK');
  });

  it('builds WEEK, MONTH, and YEAR mini-heatmaps', () => {
    const habit = makeHabit('h1', '2026-01-01T00:00:00.000Z');
    const summary = makeSummary(habit, ['2026-12-22']);

    const week = buildHabitMiniHeatmap(summary, 'WEEK', '2026-12-22', '2026-12-22', 'es');
    expect(week.cells).toHaveLength(7);
    expect(week.cells[0]?.date).toBe('2026-12-21'); // Monday
    expect(week.cells[1]?.completed).toBe(true);
    expect(week.cells[1]?.isSelected).toBe(true);
    expect(week.cells[2]?.isFuture).toBe(true);

    const month = buildHabitMiniHeatmap(summary, 'MONTH', '2026-12-22', '2026-12-22', 'es');
    expect(month.cells).toHaveLength(31);
    expect(month.cells[21]?.completed).toBe(true);

    const year = buildHabitMiniHeatmap(summary, 'YEAR', '2026-12-22', '2026-12-22', 'es');
    expect(year.cells).toHaveLength(365);
    expect(year.cells.find((c) => c.date === '2026-12-22')?.completed).toBe(true);
  });

  it('maps compliance percent to 5 text color tiers matching the heatmap scale', () => {
    expect(complianceTextColor(0)).toBe('rgba(238, 227, 225, 0.34)');
    expect(complianceTextColor(25)).toContain('42%');
    expect(complianceTextColor(50)).toContain('62%');
    expect(complianceTextColor(75)).toContain('82%');
    expect(complianceTextColor(100)).toBe('var(--accent-color)');
  });

  it('computes collective compliance Option A (period average up to selectedDate) and Option B (selected day)', () => {
    const today = '2026-12-22';
    const h1 = makeHabit('h1', '2026-12-20T00:00:00.000Z');
    const h2 = makeHabit('h2', '2026-12-20T00:00:00.000Z');
    const map = new Map<string, HabitAnalyticsSummary>([
      [h1.id, makeSummary(h1, ['2026-12-20', '2026-12-21', '2026-12-22'])],
      [h2.id, makeSummary(h2, ['2026-12-20'])],
    ]);

    const heatmap = buildCollectiveHeatmap([h1, h2], map, today, 'es');
    // Days: Dec 20 = 100%, Dec 21 = 50%, Dec 22 = 50% -> avg = 67%, day(22) = 50%
    const statsToday = computeCollectiveCompliance(heatmap, '2026-12-22');
    expect(statsToday).toEqual({
      periodPercent: 67,
      selectedDayPercent: 50,
      selectedDayCompleted: 1,
      totalActive: 2,
    });

    // Filtering by Dec 21 -> avg(100, 50) = 75%, day(21) = 50%
    const statsPast = computeCollectiveCompliance(heatmap, '2026-12-21');
    expect(statsPast.periodPercent).toBe(75);
    expect(statsPast.selectedDayPercent).toBe(50);
  });

  it('computes period metrics for BOOLEAN and DISCRETE (counting unrecorded days as 0)', () => {
    const today = '2026-12-23'; // Wednesday (3 elapsed days in week: Mon 21, Tue 22, Wed 23)
    const boolDaily = makeHabit('b1', '2026-12-01T00:00:00.000Z', { modality: 'BOOLEAN', recurrence: 'DAILY' });
    const boolSummary = makeSummary(boolDaily, ['2026-12-21', '2026-12-23']);
    const boolMetrics = computeHabitPeriodMetrics(boolDaily, boolSummary, 'WEEK', today, today);
    expect(boolMetrics.completedDays).toBe(2);
    expect(boolMetrics.expectedDays).toBe(3);
    expect(boolMetrics.complianceRate).toBe(67);

    const boolWeekly = makeHabit('b2', '2026-12-01T00:00:00.000Z', { modality: 'BOOLEAN', recurrence: 'WEEKLY', targetThreshold: 1 });
    const weeklyMetrics = computeHabitPeriodMetrics(boolWeekly, makeSummary(boolWeekly, ['2026-12-21']), 'WEEK', today, today);
    expect(weeklyMetrics.complianceRate).toBe(100);

    const discrete = makeHabit('d1', '2026-12-01T00:00:00.000Z', { modality: 'DISCRETE', recurrence: 'DAILY', targetThreshold: 10 });
    const discreteSummary: HabitAnalyticsSummary = {
      ...makeSummary(discrete, []),
      allEntries: [
        { date: '2026-12-21', completed: false, value: 5, level: 2 },
        { date: '2026-12-22', completed: false, value: 0, level: 0 }, // unrecorded day -> counted as 0
        { date: '2026-12-23', completed: true, value: 15, level: 4 },
      ],
    };
    const discreteMetrics = computeHabitPeriodMetrics(discrete, discreteSummary, 'WEEK', today, today);
    expect(discreteMetrics.recordedDays).toBe(2);
    expect(discreteMetrics.average).toBe(6.7);
    expect(discreteMetrics.min).toBe(0);
    expect(discreteMetrics.max).toBe(15);
    expect(discreteMetrics.complianceRate).toBe(33);
  });

  it('sorts habit items by COVERAGE_DESC, COVERAGE_ASC, and CUSTOM order', () => {
    const makeItem = (id: string, name: string) => ({
      habit: makeHabit(id, '2026-12-01T00:00:00.000Z', { name }),
      entry: null,
      monthlyStats: { completedDays: 0, totalVolume: 0, adherenceRate: 0, currentStreak: 0, maxStreak: 0 },
    });

    const items = [makeItem('a', 'Alpha'), makeItem('b', 'Beta'), makeItem('c', 'Gamma')];
    const coverage = new Map<string, number>([['a', 40], ['b', 90], ['c', 10]]);

    expect(sortHabitItems(items, 'COVERAGE_DESC', [], coverage).map((i) => i.habit.id)).toEqual(['b', 'a', 'c']);
    expect(sortHabitItems(items, 'COVERAGE_ASC', [], coverage).map((i) => i.habit.id)).toEqual(['c', 'a', 'b']);
    // Habit 'b' not in custom order -> appended at the end
    expect(sortHabitItems(items, 'CUSTOM', ['c', 'a'], coverage).map((i) => i.habit.id)).toEqual(['c', 'a', 'b']);
  });

  it('reorders visible habit IDs while preserving hidden habits positions', () => {
    const all = ['a', 'b', 'c', 'd'];
    // Suppose 'b' is hidden by a filter, visible are ['a', 'c', 'd']
    const movedForward = reorderHabitIds(all, ['a', 'c', 'd'], ['a', 'b', 'c', 'd'], 'a', 'd');
    expect(movedForward).toEqual(['c', 'b', 'd', 'a']);

    const movedBackward = reorderHabitIds(all, ['a', 'c', 'd'], ['a', 'b', 'c', 'd'], 'd', 'a');
    expect(movedBackward).toEqual(['d', 'b', 'a', 'c']);
  });

  it('counts WEEKLY and MONTHLY habits as completed across their entire elapsed period in collective heatmap', () => {
    const today = '2026-12-24'; // Thursday of ISO week 2026-12-21..2026-12-27
    const weekly = makeHabit('w1', '2026-12-21T00:00:00.000Z', {
      modality: 'BOOLEAN',
      recurrence: 'WEEKLY',
    });
    const map = new Map<string, HabitAnalyticsSummary>([
      [weekly.id, makeSummary(weekly, ['2026-12-22'])], // Tuesday
    ]);

    const collective = buildCollectiveHeatmap([weekly], map, today, 'es');
    const thuCell = collective.cells.find((c) => c.date === '2026-12-24');
    expect(thuCell?.completedCount).toBe(1);
    expect(thuCell?.percent).toBe(100);
    expect(computeCollectiveStreak([weekly], map, today)).toBe(4);
  });

  it('clamps heatmap range by habit recurrence and resolves global vs custom filter', () => {
    expect(clampHeatmapRangeForRecurrence('WEEK', 'DAILY')).toBe('WEEK');
    expect(clampHeatmapRangeForRecurrence('MONTH', 'DAILY')).toBe('MONTH');
    expect(clampHeatmapRangeForRecurrence('YEAR', 'DAILY')).toBe('YEAR');

    expect(clampHeatmapRangeForRecurrence('WEEK', 'WEEKLY')).toBe('MONTH');
    expect(clampHeatmapRangeForRecurrence('MONTH', 'WEEKLY')).toBe('MONTH');
    expect(clampHeatmapRangeForRecurrence('YEAR', 'WEEKLY')).toBe('YEAR');

    expect(clampHeatmapRangeForRecurrence('WEEK', 'MONTHLY')).toBe('YEAR');
    expect(clampHeatmapRangeForRecurrence('MONTH', 'MONTHLY')).toBe('YEAR');
    expect(clampHeatmapRangeForRecurrence('YEAR', 'MONTHLY')).toBe('YEAR');

    expect(resolveEffectiveHeatmapRange('WEEK', 'YEAR', 'DAILY')).toBe('WEEK');
    expect(resolveEffectiveHeatmapRange('WEEK', 'YEAR', 'WEEKLY')).toBe('MONTH');
    expect(resolveEffectiveHeatmapRange('MONTH', 'WEEK', 'MONTHLY')).toBe('YEAR');
    expect(resolveEffectiveHeatmapRange('CUSTOM', 'WEEK', 'WEEKLY')).toBe('MONTH');
    expect(resolveEffectiveHeatmapRange('CUSTOM', 'MONTH', 'MONTHLY')).toBe('YEAR');
    expect(resolveEffectiveHeatmapRange('CUSTOM', undefined)).toBe('WEEK');
  });

  it('fills the entire ISO week for completed WEEKLY habits and highlights only logged days', () => {
    const today = '2026-12-24'; // Thursday of ISO week 2026-12-21..2026-12-27
    const weeklyBool = makeHabit('wb', '2026-12-01T00:00:00.000Z', {
      modality: 'BOOLEAN',
      recurrence: 'WEEKLY',
    });
    const boolSummary = makeSummary(weeklyBool, ['2026-12-22']); // Tuesday

    // Range WEEK clamps to MONTH for WEEKLY habits
    const month = buildHabitMiniHeatmap(boolSummary, 'WEEK', today, today, 'es', weeklyBool);
    expect(month.range).toBe('MONTH');
    expect(month.cells).toHaveLength(31);

    // Every day of ISO week Dec 21..27 is filled & marked periodCompleted
    for (let day = 21; day <= 27; day += 1) {
      const cell = month.cells.find((c) => c.date === `2026-12-${day}`);
      expect(cell?.isPeriodCompleted).toBe(true);
      expect(cell?.level).toBe(4);
      expect(cell?.isLoggedDay).toBe(day === 22);
    }
    // Previous week (e.g. Dec 20) stays empty
    const prevCell = month.cells.find((c) => c.date === '2026-12-20');
    expect(prevCell?.isPeriodCompleted).toBe(false);
    expect(prevCell?.level).toBe(0);
    expect(prevCell?.isLoggedDay).toBe(false);

    // YEAR view also fills the full week and flags only logged days
    const year = buildHabitMiniHeatmap(boolSummary, 'YEAR', today, today, 'es', weeklyBool);
    expect(year.range).toBe('YEAR');
    expect(year.cells.find((c) => c.date === '2026-12-22')?.isLoggedDay).toBe(true);
    expect(year.cells.find((c) => c.date === '2026-12-26')?.isPeriodCompleted).toBe(true);
    expect(year.cells.find((c) => c.date === '2026-12-26')?.isLoggedDay).toBe(false);

    // Partial discrete weekly habit: only logged days show partial level, rest stay empty
    const weeklyRun = makeHabit('wr', '2026-12-01T00:00:00.000Z', {
      modality: 'DISCRETE',
      recurrence: 'WEEKLY',
      targetThreshold: 20,
      unit: 'km',
    });
    const runSummary: HabitAnalyticsSummary = {
      ...makeSummary(weeklyRun, []),
      allEntries: [
        { date: '2026-12-21', completed: false, value: 8, level: 2 },
        { date: '2026-12-23', completed: false, value: 4, level: 1 },
      ],
    };

    const m60 = computeHabitPeriodMetrics(weeklyRun, runSummary, 'WEEK', today, today);
    expect(m60.complianceRate).toBe(60);

    const partialMonth = buildHabitMiniHeatmap(runSummary, 'MONTH', today, today, 'es', weeklyRun);
    expect(partialMonth.cells.find((c) => c.date === '2026-12-21')?.isLoggedDay).toBe(true);
    expect(partialMonth.cells.find((c) => c.date === '2026-12-21')?.level).toBeGreaterThan(0);
    expect(partialMonth.cells.find((c) => c.date === '2026-12-21')?.isPeriodCompleted).toBe(false);
    expect(partialMonth.cells.find((c) => c.date === '2026-12-22')?.isLoggedDay).toBe(false);
    expect(partialMonth.cells.find((c) => c.date === '2026-12-22')?.level).toBe(0);
  });

  it('fills the entire month in YEAR view for completed MONTHLY habits and highlights only logged days', () => {
    const today = '2026-12-24';
    const monthly = makeHabit('mo', '2026-01-01T00:00:00.000Z', {
      modality: 'BOOLEAN',
      recurrence: 'MONTHLY',
    });
    const summary = makeSummary(monthly, ['2026-12-05']);

    // WEEK and MONTH clamp to YEAR for MONTHLY habits
    const clampedFromWeek = buildHabitMiniHeatmap(summary, 'WEEK', today, today, 'es', monthly);
    expect(clampedFromWeek.range).toBe('YEAR');
    const clampedFromMonth = buildHabitMiniHeatmap(summary, 'MONTH', today, today, 'es', monthly);
    expect(clampedFromMonth.range).toBe('YEAR');

    const decCells = clampedFromWeek.cells.filter((c) => c.date.startsWith('2026-12-'));
    expect(decCells).toHaveLength(31);
    expect(decCells.every((c) => c.isPeriodCompleted && c.level === 4)).toBe(true);
    expect(decCells.filter((c) => c.isLoggedDay).map((c) => c.date)).toEqual(['2026-12-05']);

    const novCells = clampedFromWeek.cells.filter((c) => c.date.startsWith('2026-11-'));
    expect(novCells.every((c) => !c.isPeriodCompleted && c.level === 0 && !c.isLoggedDay)).toBe(true);
  });
});
