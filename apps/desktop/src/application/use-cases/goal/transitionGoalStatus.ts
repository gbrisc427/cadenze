import type { GoalTransitionStatusRequest, GoalWithProgress } from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import {
  assertGoalTransitionAllowed,
  resolveGoalAutoStatus,
} from '../../../domain/goal/goalRules';
import { hydrateGoals, requireActiveVaultPath } from './helpers';

export async function transitionGoalStatus(
  request: GoalTransitionStatusRequest,
  appStatePort: AppStatePort,
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
): Promise<GoalWithProgress> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const goals = await goalRepo.readGoals(vaultRoot);
  const idx = goals.findIndex((goal) => goal.id === request.id);
  if (idx === -1) {
    throw new Error(`GOAL_NOT_FOUND: ${request.id}`);
  }

  const current = goals[idx]!;
  const [currentHydrated] = await hydrateGoals(vaultRoot, [current], habitRepo, stateRepo);
  assertGoalTransitionAllowed(current.status, request.nextStatus, currentHydrated!.overallProgress);

  const candidate = {
    ...current,
    status: request.nextStatus,
  };
  const nextStatus = resolveGoalAutoStatus(candidate, currentHydrated!.overallProgress);

  const updated = {
    ...current,
    status: nextStatus,
  };

  const nextGoals = [...goals];
  nextGoals[idx] = updated;
  await goalRepo.writeGoals(vaultRoot, nextGoals);

  return {
    ...currentHydrated!,
    goal: {
      ...currentHydrated!.goal,
      status: nextStatus,
    },
  };
}
