import {
  ALLOWED_GOAL_TRANSITIONS,
  addDaysUtc,
  getAllowedGoalTransitions,
  isGoalTransitionAllowed,
  type GoalDefinition,
  type GoalPeriodProgress,
  type GoalRecurrence,
  type GoalStatus,
  type GoalWithProgress,
} from '@cadenze/shared';
import { getPeriodBoundsUtc } from '../habit/habitRules';
import {
  GOAL_COMPUTATION_STRATEGIES,
  type GoalComputationHabitEntry,
  type GoalComputationStateEntry,
  type GoalComputationValidationInput,
  type GoalProgressContext,
} from './goalStrategies';

export {
  ALLOWED_GOAL_TRANSITIONS,
  getAllowedGoalTransitions,
  isGoalTransitionAllowed,
  type GoalComputationHabitEntry,
  type GoalComputationStateEntry,
  type GoalComputationValidationInput,
  type GoalProgressContext,
};

/**
 * Valida que la fecha límite sea obligatoria en metas puntuales y, si se indica,
 * no anterior a la fecha de inicio.
 */
export function assertGoalDatesValid(
  startDate: string,
  deadline: string | undefined,
  recurrence: GoalRecurrence = 'NONE',
): void {
  if (recurrence === 'NONE') {
    if (!deadline || deadline < startDate) {
      throw new Error(`INVALID_GOAL_DATES: deadline (${deadline ?? 'missing'}) < startDate (${startDate})`);
    }
    return;
  }

  if (deadline && deadline < startDate) {
    throw new Error(`INVALID_GOAL_DATES: deadline (${deadline}) < startDate (${startDate})`);
  }
}

/**
 * Devuelve la clave y los límites [inicio, fin] del ciclo semanal (lunes-domingo)
 * o mensual (01..último día) para una fecha dada.
 */
export function getGoalPeriodBounds(
  recurrence: 'WEEKLY' | 'MONTHLY',
  referenceDate: string,
): { periodKey: string; periodStart: string; periodEnd: string } {
  const bounds = getPeriodBoundsUtc(recurrence, referenceDate);
  const periodKey =
    recurrence === 'WEEKLY' ? bounds.periodStart : bounds.periodStart.slice(0, 7);
  return {
    periodKey,
    periodStart: bounds.periodStart,
    periodEnd: bounds.periodEnd,
  };
}

/**
 * Devuelve una fecha dentro del período inmediatamente anterior a `periodStart`.
 */
export function getPreviousGoalPeriodDate(
  recurrence: 'WEEKLY' | 'MONTHLY',
  periodStart: string,
): string {
  return recurrence === 'WEEKLY'
    ? addDaysUtc(periodStart, -7)
    : addDaysUtc(periodStart, -1);
}

/**
 * Valida la máquina de 4 estados (RF-MET-03).
 */
export function assertGoalTransitionAllowed(
  current: GoalStatus,
  next: GoalStatus,
  overallProgress: number = 0,
): void {
  if (!isGoalTransitionAllowed(current, next, overallProgress)) {
    throw new Error(`INVALID_GOAL_TRANSITION: ${current} -> ${next}`);
  }
}

/**
 * Determina si una meta ACTIVA debe pasar automáticamente a COMPLETED al alcanzar el 100%.
 */
export function shouldAutoCompleteGoal(
  goal: GoalDefinition,
  overallProgress: number,
): boolean {
  return goal.status === 'ACTIVE' && overallProgress >= 100;
}

/**
 * Resuelve el estado automático según progreso:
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

/**
 * Verifica que la configuración de cálculo de la meta sea coherente con su catálogo vinculado.
 */
export function assertGoalComputationConfigValid(input: GoalComputationValidationInput): void {
  GOAL_COMPUTATION_STRATEGIES[input.computationType].validateConfig(input);
}

/**
 * Calcula el progreso de una meta según sus 3 estrategias registradas (TF-I5-01).
 * Para metas recurrentes (`WEEKLY` / `MONTHLY`), evalúa el ciclo actual en torno a
 * `referenceDate` y calcula la racha y el total de ciclos completados.
 */
export function computeGoalProgress(
  goal: GoalDefinition,
  context: GoalProgressContext = {},
  referenceDate: string,
): GoalWithProgress {
  const strategy = GOAL_COMPUTATION_STRATEGIES[goal.computationType];
  const recurrence = goal.recurrence ?? 'NONE';
  if (recurrence === 'NONE') {
    const evaluated = strategy.evaluateWindow(
      goal,
      context,
      goal.startDate,
      goal.deadline ?? '9999-12-31',
      null,
    );
    return {
      goal,
      overallProgress: evaluated.overallProgress,
      currentMetricValue: evaluated.currentMetricValue,
      targetMetricValue: evaluated.targetMetricValue,
      completedMilestones: evaluated.completedMilestones,
      totalMilestones: evaluated.totalMilestones,
      linkedEntityName: evaluated.linkedEntityName,
      linkedEntityUnit: evaluated.linkedEntityUnit,
    };
  }

  const currentBounds = getGoalPeriodBounds(recurrence, referenceDate);
  const startBounds = getGoalPeriodBounds(recurrence, goal.startDate);

  const effectiveCurrentStart =
    currentBounds.periodStart < goal.startDate ? goal.startDate : currentBounds.periodStart;
  const currentEval = strategy.evaluateWindow(
    goal,
    context,
    effectiveCurrentStart,
    currentBounds.periodEnd,
    currentBounds.periodKey,
  );
  const currentCompleted = currentEval.overallProgress >= 100;

  let completedPeriods = currentCompleted ? 1 : 0;
  let currentStreak = currentCompleted ? 1 : 0;
  let streakBroken = false;

  let cursorBounds = currentBounds;
  const maxIterations = 500;
  for (let i = 0; i < maxIterations; i += 1) {
    if (cursorBounds.periodStart <= startBounds.periodStart) {
      break;
    }
    const prevDate = getPreviousGoalPeriodDate(recurrence, cursorBounds.periodStart);
    const prevBounds = getGoalPeriodBounds(recurrence, prevDate);
    if (prevBounds.periodStart < startBounds.periodStart) {
      break;
    }
    const effStart =
      prevBounds.periodStart < goal.startDate ? goal.startDate : prevBounds.periodStart;
    const prevEval = strategy.evaluateWindow(
      goal,
      context,
      effStart,
      prevBounds.periodEnd,
      prevBounds.periodKey,
    );
    const prevCompleted = prevEval.overallProgress >= 100;
    if (prevCompleted) {
      completedPeriods += 1;
      if (!streakBroken) {
        currentStreak += 1;
      }
    } else {
      streakBroken = true;
    }
    cursorBounds = prevBounds;
  }

  const periodProgress: GoalPeriodProgress = {
    periodKey: currentBounds.periodKey,
    periodStart: currentBounds.periodStart,
    periodEnd: currentBounds.periodEnd,
    completed: currentCompleted,
    currentStreak,
    completedPeriods,
  };

  return {
    goal:
      goal.computationType === 'MILESTONES'
        ? { ...goal, milestones: currentEval.projectedMilestones }
        : goal,
    overallProgress: currentEval.overallProgress,
    currentMetricValue: currentEval.currentMetricValue,
    targetMetricValue: currentEval.targetMetricValue,
    completedMilestones: currentEval.completedMilestones,
    totalMilestones: currentEval.totalMilestones,
    linkedEntityName: currentEval.linkedEntityName,
    linkedEntityUnit: currentEval.linkedEntityUnit,
    periodProgress,
  };
}
