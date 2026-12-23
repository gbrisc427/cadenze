import type { GoalListRequest, GoalWithProgress } from '@cadenze/shared';
import { shouldAutoCompleteGoal } from '../../../domain/goal/goalRules';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import { hydrateGoals, requireActiveVaultPath, sortHydratedGoals } from './helpers';

export async function listGoals(
  request: GoalListRequest,
  appStatePort: AppStatePort,
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
): Promise<GoalWithProgress[]> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const allGoals = await goalRepo.readGoals(vaultRoot);
  const hydratedAll = await hydrateGoals(vaultRoot, allGoals, habitRepo, stateRepo);

  const autoCompletedIds = new Set(
    hydratedAll
      .filter((item) => shouldAutoCompleteGoal(item.goal, item.overallProgress))
      .map((item) => item.goal.id),
  );

  let synced = hydratedAll;
  if (autoCompletedIds.size > 0) {
    const updatedAllGoals = allGoals.map((goal) =>
      autoCompletedIds.has(goal.id) ? { ...goal, status: 'COMPLETED' as const } : goal,
    );
    await goalRepo.writeGoals(vaultRoot, updatedAllGoals);
    synced = hydratedAll.map((item) =>
      autoCompletedIds.has(item.goal.id)
        ? { ...item, goal: { ...item.goal, status: 'COMPLETED' as const } }
        : item,
    );
  }

  const filtered = request?.status
    ? synced.filter((item) => item.goal.status === request.status)
    : synced;

  return sortHydratedGoals(filtered);
}
