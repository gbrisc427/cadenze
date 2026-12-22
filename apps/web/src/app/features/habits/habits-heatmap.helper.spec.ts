import { describe, expect, it } from 'vitest';
import type { HabitAnalyticsSummary, HabitDefinition, HeatmapCell } from '@cadenze/shared';
import {
  buildCollectiveHeatmap,
  buildHabitMiniHeatmap,
  computeCollectiveLevel,
  computeCollectiveStreak,
  resolveEffectiveHeatmapRange,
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
});
