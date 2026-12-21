import { describe, expect, it } from 'vitest';
import type { HabitDefinition } from '@cadenze/shared';
import {
  assertHabitDateNotFuture,
  computeMonthlyHabitStats,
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
});
