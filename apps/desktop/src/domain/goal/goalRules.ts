import type {
  GoalComputationType,
  GoalDefinition,
  GoalStatus,
  GoalWithProgress,
  HabitDefinition,
  StateDefinition,
} from '@cadenze/shared';
import { roundToDecimalPlaces } from '../state/stateRules';

export const ALLOWED_GOAL_TRANSITIONS: Record<GoalStatus, ReadonlyArray<GoalStatus>> = {
  DRAFT: ['ACTIVE', 'ABANDONED'],
  ACTIVE: ['DRAFT', 'ABANDONED'],
  COMPLETED: ['DRAFT'],
  ABANDONED: ['ACTIVE', 'DRAFT'],
};

export interface GoalComputationHabitEntry {
  date: string;
  completed: boolean;
  value: number;
}

export interface GoalComputationStateEntry {
  date: string;
  value: number | null;
}

export interface GoalProgressContext {
  habit?: HabitDefinition;
  habitEntries?: ReadonlyArray<GoalComputationHabitEntry>;
  state?: StateDefinition;
  stateEntries?: ReadonlyArray<GoalComputationStateEntry>;
}

function clamp0To100(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Valida que la fecha limite sea obligatoria y no anterior a la fecha de inicio.
 */
export function assertGoalDatesValid(startDate: string, deadline: string): void {
  if (!deadline || deadline < startDate) {
    throw new Error(`INVALID_GOAL_DATES: deadline (${deadline}) < startDate (${startDate})`);
  }
}

/**
 * Devuelve las transiciones permitidas desde un estado considerando el progreso actual.
 * Una meta en DRAFT al 100% solo puede volver a COMPLETED.
 */
export function getAllowedGoalTransitions(
  current: GoalStatus,
  overallProgress: number = 0,
): ReadonlyArray<GoalStatus> {
  if (current === 'DRAFT' && overallProgress >= 100) {
    return ['COMPLETED'];
  }
  return ALLOWED_GOAL_TRANSITIONS[current];
}

/**
 * Valida la maquina de 4 estados (RF-MET-03).
 */
export function assertGoalTransitionAllowed(
  current: GoalStatus,
  next: GoalStatus,
  overallProgress: number = 0,
): void {
  if (current === next) {
    return;
  }

  const allowed = getAllowedGoalTransitions(current, overallProgress);
  if (!allowed.includes(next)) {
    throw new Error(`INVALID_GOAL_TRANSITION: ${current} -> ${next}`);
  }
}

/**
 * Determina si una meta ACTIVA debe pasar automaticamente a COMPLETED al alcanzar el 100%.
 */
export function shouldAutoCompleteGoal(
  goal: GoalDefinition,
  overallProgress: number,
): boolean {
  return goal.status === 'ACTIVE' && overallProgress >= 100;
}

/**
 * Resuelve el estado automatico segun progreso:
 * - ACTIVE con >= 100% -> COMPLETED
 * - COMPLETED con < 100% -> ACTIVE
 */
export function resolveGoalAutoStatus(
  goal: GoalDefinition,
  overallProgress: number,
): GoalStatus {
  if (goal.status === 'ACTIVE' && overallProgress >= 100) {
    return 'COMPLETED';
  }
  if (goal.status === 'COMPLETED' && overallProgress < 100) {
    return 'ACTIVE';
  }
  return goal.status;
}

export interface GoalComputationValidationInput {
  computationType: GoalComputationType;
  targetMetricValue?: number;
  linkedHabit?: HabitDefinition;
  linkedState?: StateDefinition;
}

/**
 * Verifica que la configuracion de calculo de la meta sea coherente con su catalogo vinculado.
 */
export function assertGoalComputationConfigValid(input: GoalComputationValidationInput): void {
  if (input.computationType === 'MILESTONES') {
    return;
  }

  if (input.computationType === 'HABIT_ACCUMULATION') {
    if (!input.linkedHabit) {
      throw new Error('LINKED_HABIT_NOT_FOUND');
    }
    if (
      input.targetMetricValue === undefined ||
      !Number.isFinite(input.targetMetricValue) ||
      input.targetMetricValue <= 0
    ) {
      throw new Error('INVALID_GOAL_TARGET: habit target must be > 0');
    }
    return;
  }

  if (!input.linkedState) {
    throw new Error('LINKED_STATE_NOT_FOUND');
  }
  if (
    input.targetMetricValue === undefined ||
    !Number.isFinite(input.targetMetricValue) ||
    input.targetMetricValue < input.linkedState.minScale ||
    input.targetMetricValue > input.linkedState.maxScale
  ) {
    throw new Error(
      `INVALID_GOAL_TARGET: state target must be in [${input.linkedState.minScale}, ${input.linkedState.maxScale}]`,
    );
  }
}

/**
 * Calcula el progreso de una meta segun sus 3 motores puros (TF-I5-01).
 */
export function computeGoalProgress(
  goal: GoalDefinition,
  context: GoalProgressContext = {},
): GoalWithProgress {
  if (goal.computationType === 'MILESTONES') {
    const totalMilestones = goal.milestones.length;
    const completedMilestones = goal.milestones.filter((m) => m.completed).length;
    const overallProgress =
      totalMilestones === 0 ? 0 : round1((completedMilestones / totalMilestones) * 100);

    return {
      goal,
      overallProgress,
      currentMetricValue: completedMilestones,
      targetMetricValue: totalMilestones,
      completedMilestones,
      totalMilestones,
      linkedEntityName: null,
      linkedEntityUnit: null,
    };
  }

  if (goal.computationType === 'HABIT_ACCUMULATION') {
    const habit = context.habit;
    const entries = context.habitEntries ?? [];
    let accumulated = 0;

    for (const entry of entries) {
      if (entry.date < goal.startDate || entry.date > goal.deadline) {
        continue;
      }
      accumulated += habit?.modality === 'BOOLEAN' ? (entry.completed ? 1 : 0) : entry.value;
    }

    const target = goal.targetMetricValue ?? 0;
    const overallProgress =
      target > 0 ? clamp0To100(round1((accumulated / target) * 100)) : 0;

    return {
      goal,
      overallProgress,
      currentMetricValue: accumulated,
      targetMetricValue: target > 0 ? target : null,
      completedMilestones: 0,
      totalMilestones: 0,
      linkedEntityName: habit?.name ?? null,
      linkedEntityUnit: habit?.unit ?? null,
    };
  }

  const state = context.state;
  const entries = context.stateEntries ?? [];
  const realValues: number[] = [];

  for (const entry of entries) {
    if (entry.date < goal.startDate || entry.date > goal.deadline) {
      continue;
    }
    // Omision estricta de `null` mientras `0` cuenta como valor real.
    if (entry.value !== null) {
      realValues.push(entry.value);
    }
  }

  const target = goal.targetMetricValue ?? state?.maxScale ?? null;
  if (!state || realValues.length === 0 || target === null) {
    return {
      goal,
      overallProgress: 0,
      currentMetricValue: null,
      targetMetricValue: target,
      completedMilestones: 0,
      totalMilestones: 0,
      linkedEntityName: state?.name ?? null,
      linkedEntityUnit: state?.unit ?? null,
    };
  }

  const places = state.decimalPlaces ?? 0;
  const sum = realValues.reduce((acc, current) => acc + current, 0);
  const avg = roundToDecimalPlaces(sum / realValues.length, Math.max(1, places));
  const direction = goal.targetDirection ?? 'AT_LEAST';

  let overallProgress = 0;
  if (direction === 'AT_LEAST') {
    if (target <= state.minScale) {
      overallProgress = avg >= target ? 100 : 0;
    } else {
      overallProgress = clamp0To100(
        round1(((avg - state.minScale) / (target - state.minScale)) * 100),
      );
    }
  } else {
    if (avg <= target) {
      overallProgress = 100;
    } else if (state.maxScale <= target) {
      overallProgress = 0;
    } else {
      overallProgress = clamp0To100(
        round1(((state.maxScale - avg) / (state.maxScale - target)) * 100),
      );
    }
  }

  return {
    goal,
    overallProgress,
    currentMetricValue: avg,
    targetMetricValue: target,
    completedMilestones: 0,
    totalMilestones: 0,
    linkedEntityName: state.name,
    linkedEntityUnit: state.unit ?? null,
  };
}
