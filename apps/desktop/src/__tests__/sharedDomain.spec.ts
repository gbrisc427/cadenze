import { describe, expect, it } from 'vitest';
import {
  HABIT_HEATMAP_LEVEL4_RATIO,
  addDaysUtc,
  assertDateNotFuture,
  computeHabitIntensityLevel,
  computeStateValueStats,
  createJournalTagRegex,
  createJournalWikilinkRegex,
  daysBetweenDateKeys,
  formatLocalDateKey,
  getAllowedGoalTransitions,
  getDaysInMonthFromKey,
  getIsoWeekKeyUtc,
  getMondayOfWeekUtc,
  isGoalTransitionAllowed,
  pad2,
} from '@cadenze/shared';

describe('@cadenze/shared domain primitives', () => {
  it('computes calendar dates accurately across month and year boundaries', () => {
    expect(pad2(4)).toBe('04');
    expect(formatLocalDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(addDaysUtc('2026-12-31', 1)).toBe('2027-01-01');
    expect(getDaysInMonthFromKey('2024-02')).toBe(29);
    expect(getDaysInMonthFromKey('2026-02')).toBe(28);
    expect(getMondayOfWeekUtc('2026-12-27')).toBe('2026-12-21');
    expect(daysBetweenDateKeys('2026-12-20', '2026-12-27')).toBe(7);
    expect(getIsoWeekKeyUtc('2026-12-29')).toBe('2026-W53');
    expect(() => assertDateNotFuture('2026-12-28', '2026-12-27')).toThrow(/FUTURE_LOG_FORBIDDEN/);
  });

  it('enforces strict null vs 0 semantics for state statistics', () => {
    expect(computeStateValueStats([null, null], 1)).toEqual({
      recordedDays: 0,
      average: null,
      min: null,
      max: null,
    });
    expect(computeStateValueStats([8, 0, null], 1)).toEqual({
      recordedDays: 2,
      average: 4,
      min: 0,
      max: 8,
    });
  });

  it('standardizes habit heatmap level 4 threshold at >= 1.5', () => {
    expect(HABIT_HEATMAP_LEVEL4_RATIO).toBe(1.5);
    expect(computeHabitIntensityLevel(0)).toBe(0);
    expect(computeHabitIntensityLevel(0.49)).toBe(1);
    expect(computeHabitIntensityLevel(0.99)).toBe(2);
    expect(computeHabitIntensityLevel(1.25)).toBe(3);
    expect(computeHabitIntensityLevel(1.49)).toBe(3);
    expect(computeHabitIntensityLevel(1.5)).toBe(4);
    expect(computeHabitIntensityLevel(2.1)).toBe(4);
  });

  it('validates the 4-state goal transition machine', () => {
    expect(getAllowedGoalTransitions('DRAFT', 0)).toEqual(['ACTIVE', 'ABANDONED']);
    expect(getAllowedGoalTransitions('DRAFT', 100)).toEqual(['COMPLETED']);
    expect(isGoalTransitionAllowed('DRAFT', 'ACTIVE', 100)).toBe(false);
    expect(isGoalTransitionAllowed('DRAFT', 'COMPLETED', 100)).toBe(true);
  });

  it('matches canonical journal tags and strict UUID wikilinks', () => {
    const text = 'Hoy #bienvenida [[habit:00000000-0000-4000-8000-000000000001|Leer]] [[habit:bad|No]]';
    const tags = Array.from(text.matchAll(createJournalTagRegex()), (m) => m[1]);
    const links = Array.from(text.matchAll(createJournalWikilinkRegex()), (m) => m[2]);
    expect(tags).toEqual(['bienvenida']);
    expect(links).toEqual(['00000000-0000-4000-8000-000000000001']);
  });
});
