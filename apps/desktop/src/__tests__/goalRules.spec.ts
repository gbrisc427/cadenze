import { describe, expect, it } from 'vitest';
import type { GoalDefinition, HabitDefinition, StateDefinition } from '@cadenze/shared';
import {
  assertGoalDatesValid,
  assertGoalTransitionAllowed,
  computeGoalProgress,
  resolveGoalAutoStatus,
} from '../domain/goal/goalRules';

const baseHabit: HabitDefinition = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Leer',
  modality: 'DISCRETE',
  recurrence: 'DAILY',
  targetThreshold: 20,
  unit: 'páginas',
  archived: false,
  createdAt: '2026-12-01T10:00:00.000Z',
};

const baseBoolHabit: HabitDefinition = {
  ...baseHabit,
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Meditar',
  modality: 'BOOLEAN',
  targetThreshold: 1,
  unit: 'sesión',
};

const baseState: StateDefinition = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Energía',
  minScale: 0,
  maxScale: 10,
  decimalPlaces: 1,
  unit: 'pts',
  archived: false,
  createdAt: '2026-12-01T10:00:00.000Z',
};

const makeGoal = (overrides: Partial<GoalDefinition>): GoalDefinition => ({
  id: '44444444-4444-4444-8444-444444444444',
  title: 'Meta de prueba',
  status: 'ACTIVE',
  recurrence: 'NONE',
  computationType: 'MILESTONES',
  startDate: '2026-12-01',
  deadline: '2026-12-31',
  milestones: [],
  milestonePeriodCompletions: {},
  targetDirection: 'AT_LEAST',
  createdAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
});

describe('goalRules (TF-I5-01 & TF-I5-02)', () => {
  it('calcula progreso por hitos (2 de 4 = 50%)', () => {
    const goal = makeGoal({
      computationType: 'MILESTONES',
      milestones: [
        { id: '00000000-0000-4000-8000-000000000001', title: 'H1', completed: true },
        { id: '00000000-0000-4000-8000-000000000002', title: 'H2', completed: false },
        { id: '00000000-0000-4000-8000-000000000003', title: 'H3', completed: true },
        { id: '00000000-0000-4000-8000-000000000004', title: 'H4', completed: false },
      ],
    });

    const result = computeGoalProgress(goal, {}, '2026-12-20');
    expect(result.overallProgress).toBe(50);
    expect(result.completedMilestones).toBe(2);
    expect(result.totalMilestones).toBe(4);
  });

  it('calcula acumulacion de habitos discretos y booleanos dentro de [startDate, deadline]', () => {
    const discreteGoal = makeGoal({
      computationType: 'HABIT_ACCUMULATION',
      linkedHabitId: baseHabit.id,
      targetMetricValue: 100,
      startDate: '2026-12-05',
      deadline: '2026-12-20',
    });

    const discreteResult = computeGoalProgress(
      discreteGoal,
      {
        habit: baseHabit,
        habitEntries: [
          { date: '2026-12-04', completed: true, value: 40 }, // fuera de rango
          { date: '2026-12-05', completed: true, value: 25 },
          { date: '2026-12-10', completed: true, value: 35 },
          { date: '2026-12-21', completed: true, value: 50 }, // fuera de rango
        ],
      },
      '2026-12-20',
    );

    expect(discreteResult.currentMetricValue).toBe(60);
    expect(discreteResult.overallProgress).toBe(60);

    const boolGoal = makeGoal({
      computationType: 'HABIT_ACCUMULATION',
      linkedHabitId: baseBoolHabit.id,
      targetMetricValue: 4,
      startDate: '2026-12-01',
      deadline: '2026-12-10',
    });

    const boolResult = computeGoalProgress(
      boolGoal,
      {
        habit: baseBoolHabit,
        habitEntries: [
          { date: '2026-12-01', completed: true, value: 1 },
          { date: '2026-12-02', completed: false, value: 0 },
          { date: '2026-12-03', completed: true, value: 1 },
        ],
      },
      '2026-12-20',
    );

    expect(boolResult.currentMetricValue).toBe(2);
    expect(boolResult.overallProgress).toBe(50);
  });

  it('calcula tracking de estado omitiendo null e incluyendo 0 (AT_LEAST y AT_MOST)', () => {
    const atLeastGoal = makeGoal({
      computationType: 'STATE_TRACKING',
      linkedStateId: baseState.id,
      targetMetricValue: 8,
      targetDirection: 'AT_LEAST',
    });

    // Valores reales [8, 0, null] => media = 4.0 (no 2.67) => 4 / 8 = 50%
    const atLeastResult = computeGoalProgress(
      atLeastGoal,
      {
        state: baseState,
        stateEntries: [
          { date: '2026-12-02', value: 8 },
          { date: '2026-12-03', value: 0 },
          { date: '2026-12-04', value: null },
        ],
      },
      '2026-12-20',
    );

    expect(atLeastResult.currentMetricValue).toBe(4);
    expect(atLeastResult.overallProgress).toBe(50);

    const atMostGoal = makeGoal({
      computationType: 'STATE_TRACKING',
      linkedStateId: baseState.id,
      targetMetricValue: 2,
      targetDirection: 'AT_MOST',
    });

    // Media = 6 en escala 0..10 con objetivo <= 2 => (10-6)/(10-2) = 50%
    const atMostResult = computeGoalProgress(
      atMostGoal,
      {
        state: baseState,
        stateEntries: [
          { date: '2026-12-02', value: 6 },
          { date: '2026-12-03', value: null },
        ],
      },
      '2026-12-20',
    );

    expect(atMostResult.currentMetricValue).toBe(6);
    expect(atMostResult.overallProgress).toBe(50);
  });

  it('valida deadline >= startDate y maquina de 4 estados (TF-I5-02)', () => {
    expect(() => assertGoalDatesValid('2026-12-10', '2026-12-09')).toThrow('INVALID_GOAL_DATES');
    expect(() => assertGoalDatesValid('2026-12-10', '2026-12-10')).not.toThrow();

    // DRAFT (< 100%)
    expect(() => assertGoalTransitionAllowed('DRAFT', 'ACTIVE', 50)).not.toThrow();
    expect(() => assertGoalTransitionAllowed('DRAFT', 'ABANDONED', 50)).not.toThrow();
    expect(() => assertGoalTransitionAllowed('DRAFT', 'COMPLETED', 50)).toThrow(
      'INVALID_GOAL_TRANSITION',
    );

    // DRAFT (100%): solo puede volver a COMPLETED
    expect(() => assertGoalTransitionAllowed('DRAFT', 'COMPLETED', 100)).not.toThrow();
    expect(() => assertGoalTransitionAllowed('DRAFT', 'ACTIVE', 100)).toThrow(
      'INVALID_GOAL_TRANSITION',
    );
    expect(() => assertGoalTransitionAllowed('DRAFT', 'ABANDONED', 100)).toThrow(
      'INVALID_GOAL_TRANSITION',
    );

    // ACTIVE: solo a DRAFT y ABANDONED (COMPLETED es automatico)
    expect(() => assertGoalTransitionAllowed('ACTIVE', 'DRAFT')).not.toThrow();
    expect(() => assertGoalTransitionAllowed('ACTIVE', 'ABANDONED')).not.toThrow();
    expect(() => assertGoalTransitionAllowed('ACTIVE', 'COMPLETED')).toThrow(
      'INVALID_GOAL_TRANSITION',
    );

    // COMPLETED: solo a DRAFT
    expect(() => assertGoalTransitionAllowed('COMPLETED', 'DRAFT', 100)).not.toThrow();
    expect(() => assertGoalTransitionAllowed('COMPLETED', 'ACTIVE', 100)).toThrow(
      'INVALID_GOAL_TRANSITION',
    );
    expect(() => assertGoalTransitionAllowed('COMPLETED', 'ABANDONED', 100)).toThrow(
      'INVALID_GOAL_TRANSITION',
    );

    // ABANDONED: a ACTIVE y DRAFT
    expect(() => assertGoalTransitionAllowed('ABANDONED', 'ACTIVE')).not.toThrow();
    expect(() => assertGoalTransitionAllowed('ABANDONED', 'DRAFT')).not.toThrow();
    expect(() => assertGoalTransitionAllowed('ABANDONED', 'COMPLETED')).toThrow(
      'INVALID_GOAL_TRANSITION',
    );

    // resolveGoalAutoStatus: bidireccional entre ACTIVE y COMPLETED
    expect(resolveGoalAutoStatus(makeGoal({ status: 'ACTIVE' }), 100)).toBe('COMPLETED');
    expect(resolveGoalAutoStatus(makeGoal({ status: 'ACTIVE' }), 50)).toBe('ACTIVE');
    expect(resolveGoalAutoStatus(makeGoal({ status: 'COMPLETED' }), 99)).toBe('ACTIVE');
    expect(resolveGoalAutoStatus(makeGoal({ status: 'COMPLETED' }), 100)).toBe('COMPLETED');
    expect(resolveGoalAutoStatus(makeGoal({ status: 'DRAFT' }), 100)).toBe('DRAFT');
    expect(resolveGoalAutoStatus(makeGoal({ status: 'ABANDONED' }), 100)).toBe('ABANDONED');
  });

  it('permite metas recurrentes WEEKLY y MONTHLY sin deadline y evalua progreso y racha por ciclo', () => {
    expect(() => assertGoalDatesValid('2026-12-01', undefined, 'NONE')).toThrow('INVALID_GOAL_DATES');
    expect(() => assertGoalDatesValid('2026-12-01', undefined, 'WEEKLY')).not.toThrow();
    expect(() => assertGoalDatesValid('2026-12-01', undefined, 'MONTHLY')).not.toThrow();

    // WEEKLY HABIT_ACCUMULATION: semana 1 (Dec 14-20) completa (20/20), semana 2 (Dec 21-27) parcial (10/20)
    const weeklyHabitGoal = makeGoal({
      recurrence: 'WEEKLY',
      deadline: undefined,
      computationType: 'HABIT_ACCUMULATION',
      linkedHabitId: baseHabit.id,
      targetMetricValue: 20,
      startDate: '2026-12-14',
    });

    const week2Eval = computeGoalProgress(
      weeklyHabitGoal,
      {
        habit: baseHabit,
        habitEntries: [
          { date: '2026-12-15', completed: true, value: 20 },
          { date: '2026-12-22', completed: false, value: 10 },
        ],
      },
      '2026-12-23',
    );
    expect(week2Eval.currentMetricValue).toBe(10);
    expect(week2Eval.overallProgress).toBe(50);
    expect(week2Eval.periodProgress).toEqual({
      periodKey: '2026-12-21',
      periodStart: '2026-12-21',
      periodEnd: '2026-12-27',
      completed: false,
      currentStreak: 1, // grace period keeps week 1 streak alive
      completedPeriods: 1,
    });

    // WEEKLY MILESTONES: reinicio automatico al cambiar de semana + reactivacion COMPLETED -> ACTIVE
    const m1 = '00000000-0000-4000-8000-000000000001';
    const m2 = '00000000-0000-4000-8000-000000000002';
    const weeklyMilestoneGoal = makeGoal({
      recurrence: 'WEEKLY',
      deadline: undefined,
      status: 'COMPLETED',
      startDate: '2026-12-14',
      computationType: 'MILESTONES',
      milestones: [
        { id: m1, title: 'M1', completed: false },
        { id: m2, title: 'M2', completed: false },
      ],
      milestonePeriodCompletions: {
        '2026-12-14': [m1, m2],
      },
    });

    const inWeek1 = computeGoalProgress(weeklyMilestoneGoal, {}, '2026-12-18');
    expect(inWeek1.overallProgress).toBe(100);
    expect(inWeek1.goal.milestones.every((m) => m.completed)).toBe(true);
    expect(resolveGoalAutoStatus(weeklyMilestoneGoal, inWeek1.overallProgress)).toBe('COMPLETED');

    const inWeek2 = computeGoalProgress(weeklyMilestoneGoal, {}, '2026-12-21');
    expect(inWeek2.overallProgress).toBe(0);
    expect(inWeek2.goal.milestones.every((m) => !m.completed)).toBe(true);
    expect(inWeek2.periodProgress?.currentStreak).toBe(1);
    expect(resolveGoalAutoStatus(weeklyMilestoneGoal, inWeek2.overallProgress)).toBe('ACTIVE');

    // MONTHLY STATE_TRACKING: solo cuenta el mes actual
    const monthlyStateGoal = makeGoal({
      recurrence: 'MONTHLY',
      deadline: undefined,
      startDate: '2026-11-01',
      computationType: 'STATE_TRACKING',
      linkedStateId: baseState.id,
      targetMetricValue: 8,
      targetDirection: 'AT_LEAST',
    });

    const decEval = computeGoalProgress(
      monthlyStateGoal,
      {
        state: baseState,
        stateEntries: [
          { date: '2026-11-15', value: 9 },
          { date: '2026-12-05', value: 4 },
          { date: '2026-12-06', value: null },
        ],
      },
      '2026-12-10',
    );
    expect(decEval.currentMetricValue).toBe(4);
    expect(decEval.overallProgress).toBe(50);
    expect(decEval.periodProgress).toEqual({
      periodKey: '2026-12',
      periodStart: '2026-12-01',
      periodEnd: '2026-12-31',
      completed: false,
      currentStreak: 1,
      completedPeriods: 1,
    });
  });
});
