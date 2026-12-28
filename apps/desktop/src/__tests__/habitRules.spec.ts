import { describe, expect, it } from 'vitest';
import type { HabitDefinition } from '@cadenze/shared';
import {
  assertHabitDateNotFuture,
  computeHabitPeriodProgress,
  computeHabitPeriodStreaks,
  computeMonthlyHabitStats,
  getPeriodBoundsUtc,
  normalizeHabitDayEntry,
} from '../domain/habit/habitRules';

describe('habitRules (Nivel 1)', () => {
  const boolHabit: HabitDefinition = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Meditar',
    modality: 'BOOLEAN',
    recurrence: 'DAILY',
    targetThreshold: 1,
    archived: false,
    createdAt: '2026-12-01T08:00:00.000Z',
  };

  const discreteHabit: HabitDefinition = {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Leer',
    modality: 'DISCRETE',
    recurrence: 'DAILY',
    targetThreshold: 20,
    unit: 'pág',
    archived: false,
    createdAt: '2026-12-01T08:00:00.000Z',
  };

  it('TF-I3-02: blocks future log dates', () => {
    expect(() => assertHabitDateNotFuture('2026-12-22', '2026-12-21')).toThrowError(
      /FUTURE_LOG_FORBIDDEN/,
    );
    expect(() => assertHabitDateNotFuture('2026-12-21', '2026-12-21')).not.toThrow();
  });

  it('normalizes boolean and discrete habit entries against threshold', () => {
    expect(normalizeHabitDayEntry(boolHabit, 5, { completed: true })).toEqual({
      day: 5,
      completed: true,
      value: 1,
    });
    expect(normalizeHabitDayEntry(discreteHabit, 5, { value: 15 })).toEqual({
      day: 5,
      completed: false,
      value: 15,
    });
    expect(normalizeHabitDayEntry(discreteHabit, 5, { value: 25 })).toEqual({
      day: 5,
      completed: true,
      value: 25,
    });
  });

  it('computes streaks, totalVolume and adherenceRate accurately', () => {
    const entries = [
      { day: 1, completed: true, value: 20 },
      { day: 2, completed: true, value: 25 },
      { day: 3, completed: true, value: 20 },
      { day: 4, completed: false, value: 10 },
      { day: 5, completed: true, value: 30 },
    ];
    const stats = computeMonthlyHabitStats(discreteHabit, entries, '2026-12', '2026-12-06');

    expect(stats.completedDays).toBe(4);
    expect(stats.totalVolume).toBe(105);
    expect(stats.maxStreak).toBe(3);
    expect(stats.currentStreak).toBe(1);
    expect(stats.adherenceRate).toBeCloseTo(66.7, 1);
  });

  it('computes ISO week bounds across month/year boundaries and monthly bounds', () => {
    const crossYear = getPeriodBoundsUtc('WEEKLY', '2026-12-31');
    expect(crossYear.periodStart).toBe('2026-12-28');
    expect(crossYear.periodEnd).toBe('2027-01-03');
    expect(crossYear.periodKey).toBe('2026-W53');
    expect(crossYear.streakUnit).toBe('w');

    const monthBounds = getPeriodBoundsUtc('MONTHLY', '2026-12-15');
    expect(monthBounds.periodStart).toBe('2026-12-01');
    expect(monthBounds.periodEnd).toBe('2026-12-31');
    expect(monthBounds.streakUnit).toBe('m');
  });

  it('computes period progress and period streaks for WEEKLY and MONTHLY habits', () => {
    const weeklyDiscrete: HabitDefinition = {
      ...discreteHabit,
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Correr',
      recurrence: 'WEEKLY',
      targetThreshold: 20,
      unit: 'km',
    };
    const entries = new Map([
      ['2026-12-07', { completed: true, value: 20 }], // W50
      ['2026-12-14', { completed: true, value: 10 }], // W51
      ['2026-12-16', { completed: true, value: 12 }], // W51 total 22
      ['2026-12-21', { completed: true, value: 8 }], // W52
      ['2026-12-23', { completed: true, value: 12 }], // W52 total 20
    ]);

    const progW52 = computeHabitPeriodProgress(weeklyDiscrete, entries, '2026-12-24');
    expect(progW52.currentValue).toBe(20);
    expect(progW52.targetValue).toBe(20);
    expect(progW52.completed).toBe(true);
    expect(progW52.completedOnDate).toBe('2026-12-23');

    // Grace week: today is in W53 with no logs yet, W50-W52 completed => streak 3
    expect(computeHabitPeriodStreaks(weeklyDiscrete, entries, '2026-12-29')).toEqual({
      currentStreak: 3,
      maxStreak: 3,
    });

    const monthlyBool: HabitDefinition = {
      ...boolHabit,
      id: '44444444-4444-4444-8444-444444444444',
      name: 'Revision mensual',
      recurrence: 'MONTHLY',
    };
    const monthEntries = new Map([
      ['2026-09-10', { completed: true, value: 1 }],
      ['2026-10-05', { completed: true, value: 1 }],
      ['2026-11-20', { completed: true, value: 1 }],
    ]);
    // Grace month: Dec not done yet, Sep-Nov done => streak 3
    expect(computeHabitPeriodStreaks(monthlyBool, monthEntries, '2026-12-15')).toEqual({
      currentStreak: 3,
      maxStreak: 3,
    });
  });
});
