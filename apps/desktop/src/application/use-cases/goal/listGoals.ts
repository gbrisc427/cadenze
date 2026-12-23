import type { GoalListRequest, GoalStatus, GoalWithProgress } from '@cadenze/shared';
import { resolveGoalAutoStatus } from '../../../domain/goal/goalRules';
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

  const statusChanges = new Map<string, GoalStatus>();
  for (const item of hydratedAll) {
    const nextStatus = resolveGoalAutoStatus(item.goal, item.overallProgress);
    if (nextStatus !== item.goal.status) {
      statusChanges.set(item.goal.id, nextStatus);
    }
  }

  let synced = hydratedAll;
  if (statusChanges.size > 0) {
    const updatedAllGoals = allGoals.map((goal) => {
      const nextStatus = statusChanges.get(goal.id);
      return nextStatus ? { ...goal, status: nextStatus } : goal;
    });
    await goalRepo.writeGoals(vaultRoot, updatedAllGoals);
    synced = hydratedAll.map((item) => {
      const nextStatus = statusChanges.get(item.goal.id);
      return nextStatus ? { ...item, goal: { ...item.goal, status: nextStatus } } : item;
    });
  }

  const filtered = request?.status
    ? synced.filter((item) => item.goal.status === request.status)
    : synced;

  return sortHydratedGoals(filtered);
}
