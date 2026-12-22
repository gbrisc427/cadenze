import type { GoalTransitionStatusRequest, GoalWithProgress } from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import { assertGoalTransitionAllowed } from '../../../domain/goal/goalRules';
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
  assertGoalTransitionAllowed(current.status, request.nextStatus);

  const updated = {
    ...current,
    status: request.nextStatus,
  };

  const nextGoals = [...goals];
  nextGoals[idx] = updated;
  await goalRepo.writeGoals(vaultRoot, nextGoals);

  const [hydrated] = await hydrateGoals(vaultRoot, [updated], habitRepo, stateRepo);
  return hydrated!;
}
