import type { GoalIdRequest } from '@cadenze/shared';
import type { AppStatePort, GoalRepositoryPort } from '../../ports';
import { requireActiveVaultPath } from './helpers';

export async function deleteGoal(
  request: GoalIdRequest,
  appStatePort: AppStatePort,
  goalRepo: GoalRepositoryPort,
): Promise<void> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const goals = await goalRepo.readGoals(vaultRoot);
  const nextGoals = goals.filter((goal) => goal.id !== request.id);

  if (nextGoals.length === goals.length) {
    throw new Error(`GOAL_NOT_FOUND: ${request.id}`);
  }

  await goalRepo.writeGoals(vaultRoot, nextGoals);
}
