import type { GoalStatus } from '../schemas/goal.schema';

/** Mapa de transiciones permitidas en la máquina de 4 estados de Metas (RF-MET-03). */
export const ALLOWED_GOAL_TRANSITIONS: Record<GoalStatus, ReadonlyArray<GoalStatus>> = {
  DRAFT: ['ACTIVE', 'ABANDONED'],
  ACTIVE: ['COMPLETED', 'ABANDONED', 'DRAFT'],
  COMPLETED: ['ACTIVE', 'DRAFT'],
  ABANDONED: ['ACTIVE', 'DRAFT'],
};

/**
 * Devuelve las transiciones válidas desde `current` considerando el progreso actual.
 * Una meta en `DRAFT` al 100 % solo puede pasar a `COMPLETED`.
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

/** Comprueba si una transición entre estados es válida. */
export function isGoalTransitionAllowed(
  current: GoalStatus,
  next: GoalStatus,
  overallProgress: number = 0,
): boolean {
  if (current === next) {
    return true;
  }
  return getAllowedGoalTransitions(current, overallProgress).includes(next);
}
