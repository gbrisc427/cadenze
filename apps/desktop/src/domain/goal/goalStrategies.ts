import {
  roundToDecimalPlaces,
  type GoalComputationType,
  type GoalDefinition,
  type GoalMilestone,
  type HabitDefinition,
  type StateDefinition,
} from '@cadenze/shared';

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

export interface GoalComputationValidationInput {
  computationType: GoalComputationType;
  targetMetricValue?: number;
  linkedHabit?: HabitDefinition;
  linkedState?: StateDefinition;
}

export interface EvaluatedGoalWindow {
  overallProgress: number;
  currentMetricValue: number | null;
  targetMetricValue: number | null;
  completedMilestones: number;
  totalMilestones: number;
  linkedEntityName: string | null;
  linkedEntityUnit: string | null;
  projectedMilestones: GoalMilestone[];
}

export interface GoalComputationStrategy {
  validateConfig(input: GoalComputationValidationInput): void;
  evaluateWindow(
    goal: GoalDefinition,
    context: GoalProgressContext,
    windowStart: string,
    windowEnd: string,
    periodKey: string | null,
  ): EvaluatedGoalWindow;
}

function clamp0To100(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

const milestonesStrategy: GoalComputationStrategy = {
  validateConfig(): void {
    // No linked entity or target metric required for discrete milestones.
  },
  evaluateWindow(goal, _context, _windowStart, _windowEnd, periodKey): EvaluatedGoalWindow {
    const doneSet =
      periodKey !== null ? new Set(goal.milestonePeriodCompletions?.[periodKey] ?? []) : null;
    const projectedMilestones = doneSet
      ? goal.milestones.map((m) => ({ ...m, completed: doneSet.has(m.id) }))
      : goal.milestones;
    const totalMilestones = projectedMilestones.length;
    const completedMilestones = projectedMilestones.filter((m) => m.completed).length;
    const overallProgress =
      totalMilestones === 0 ? 0 : round1((completedMilestones / totalMilestones) * 100);

    return {
      overallProgress,
      currentMetricValue: completedMilestones,
      targetMetricValue: totalMilestones,
      completedMilestones,
      totalMilestones,
      linkedEntityName: null,
      linkedEntityUnit: null,
      projectedMilestones,
    };
  },
};

const habitAccumulationStrategy: GoalComputationStrategy = {
  validateConfig(input): void {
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
  },
  evaluateWindow(goal, context, windowStart, windowEnd): EvaluatedGoalWindow {
    const habit = context.habit;
    const entries = context.habitEntries ?? [];
    let accumulated = 0;

    for (const entry of entries) {
      if (entry.date < windowStart || entry.date > windowEnd) {
        continue;
      }
      accumulated += habit?.modality === 'BOOLEAN' ? (entry.completed ? 1 : 0) : entry.value;
    }

    const target = goal.targetMetricValue ?? 0;
    const overallProgress = target > 0 ? clamp0To100(round1((accumulated / target) * 100)) : 0;

    return {
      overallProgress,
      currentMetricValue: accumulated,
      targetMetricValue: target > 0 ? target : null,
      completedMilestones: 0,
      totalMilestones: 0,
      linkedEntityName: habit?.name ?? null,
      linkedEntityUnit: habit?.unit ?? null,
      projectedMilestones: goal.milestones,
    };
  },
};

const stateTrackingStrategy: GoalComputationStrategy = {
  validateConfig(input): void {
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
  },
  evaluateWindow(goal, context, windowStart, windowEnd): EvaluatedGoalWindow {
    const state = context.state;
    const entries = context.stateEntries ?? [];
    const realValues: number[] = [];

    for (const entry of entries) {
      if (entry.date < windowStart || entry.date > windowEnd) {
        continue;
      }
      // Omisión estricta de `null` mientras `0` cuenta como valor real.
      if (entry.value !== null) {
        realValues.push(entry.value);
      }
    }

    const target = goal.targetMetricValue ?? state?.maxScale ?? null;
    if (!state || realValues.length === 0 || target === null) {
      return {
        overallProgress: 0,
        currentMetricValue: null,
        targetMetricValue: target,
        completedMilestones: 0,
        totalMilestones: 0,
        linkedEntityName: state?.name ?? null,
        linkedEntityUnit: state?.unit ?? null,
        projectedMilestones: goal.milestones,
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
    } else if (avg <= target) {
      overallProgress = 100;
    } else if (state.maxScale <= target) {
      overallProgress = 0;
    } else {
      overallProgress = clamp0To100(
        round1(((state.maxScale - avg) / (state.maxScale - target)) * 100),
      );
    }

    return {
      overallProgress,
      currentMetricValue: avg,
      targetMetricValue: target,
      completedMilestones: 0,
      totalMilestones: 0,
      linkedEntityName: state.name,
      linkedEntityUnit: state.unit ?? null,
      projectedMilestones: goal.milestones,
    };
  },
};

/**
 * Registro exhaustivo OCP de estrategias de cálculo de metas.
 * Añadir un nuevo `GoalComputationType` obliga en compilación a registrar su estrategia aquí.
 */
export const GOAL_COMPUTATION_STRATEGIES: Record<GoalComputationType, GoalComputationStrategy> = {
  MILESTONES: milestonesStrategy,
  HABIT_ACCUMULATION: habitAccumulationStrategy,
  STATE_TRACKING: stateTrackingStrategy,
};
