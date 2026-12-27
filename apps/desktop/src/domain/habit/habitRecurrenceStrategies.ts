import {
  addDaysUtc,
  getDaysInMonthFromKey,
  getIsoWeekKeyUtc,
  getMondayOfWeekUtc,
  pad2,
  type HabitDefinition,
  type HabitRecurrence,
  type HabitStreakUnit,
} from '@cadenze/shared';

export interface HabitPeriodBounds {
  periodKey: string;
  periodStart: string;
  periodEnd: string;
  streakUnit: HabitStreakUnit;
}

export interface HabitRecurrenceStrategy {
  getPeriodBoundsUtc(date: string): HabitPeriodBounds;
  stepPeriodStartUtc(periodStart: string, deltaPeriods: number): string;
  computeExpectedDaysInMonth(habit: HabitDefinition, elapsedDays: number): number;
}

const dailyStrategy: HabitRecurrenceStrategy = {
  getPeriodBoundsUtc: (date) => ({
    periodKey: date,
    periodStart: date,
    periodEnd: date,
    streakUnit: 'd',
  }),
  stepPeriodStartUtc: (periodStart, deltaPeriods) => addDaysUtc(periodStart, deltaPeriods),
  computeExpectedDaysInMonth: (_habit, elapsedDays) => elapsedDays,
};

const weeklyStrategy: HabitRecurrenceStrategy = {
  getPeriodBoundsUtc: (date) => {
    const monday = getMondayOfWeekUtc(date);
    return {
      periodKey: getIsoWeekKeyUtc(date),
      periodStart: monday,
      periodEnd: addDaysUtc(monday, 6),
      streakUnit: 'w',
    };
  },
  stepPeriodStartUtc: (periodStart, deltaPeriods) => addDaysUtc(periodStart, deltaPeriods * 7),
  computeExpectedDaysInMonth: (habit, elapsedDays) =>
    Math.max(1, Math.min(elapsedDays, Math.ceil((habit.targetThreshold * elapsedDays) / 7))),
};

const monthlyStrategy: HabitRecurrenceStrategy = {
  getPeriodBoundsUtc: (date) => {
    const month = date.slice(0, 7);
    const days = getDaysInMonthFromKey(month);
    return {
      periodKey: month,
      periodStart: `${month}-01`,
      periodEnd: `${month}-${pad2(days)}`,
      streakUnit: 'm',
    };
  },
  stepPeriodStartUtc: (periodStart, deltaPeriods) => {
    const [y, m] = periodStart.split('-').map(Number);
    const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1 + deltaPeriods, 1));
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-01`;
  },
  computeExpectedDaysInMonth: (habit) => Math.max(1, Math.round(habit.targetThreshold)),
};

/**
 * Registro exhaustivo OCP de estrategias de recurrencia de hábitos.
 */
export const HABIT_RECURRENCE_STRATEGIES: Record<HabitRecurrence, HabitRecurrenceStrategy> = {
  DAILY: dailyStrategy,
  WEEKLY: weeklyStrategy,
  MONTHLY: monthlyStrategy,
};
