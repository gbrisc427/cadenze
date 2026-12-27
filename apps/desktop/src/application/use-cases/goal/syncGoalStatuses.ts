import type { GoalStatus } from '@cadenze/shared';
import { resolveGoalAutoStatus } from '../../../domain/goal/goalRules';
import type {
  ClockPort,
  GoalRepositoryPort,
  GoalStatusSyncPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import { hydrateGoals } from './helpers';

/**
 * Sincroniza automáticamente los estados de metas (`ACTIVE <-> COMPLETED`)
 * a partir de los datos actuales de hábitos y estados.
 * Solo escribe en disco si hubo cambios reales.
 */
export async function syncGoalStatusesForVault(
  vaultRoot: string,
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  referenceDate?: string,
): Promise<boolean> {
  const allGoals = await goalRepo.readGoals(vaultRoot);
  if (allGoals.length === 0) {
    return false;
  }

  const hydratedAll = await hydrateGoals(
    vaultRoot,
    allGoals,
    habitRepo,
    stateRepo,
    referenceDate,
  );

  const statusChanges = new Map<string, GoalStatus>();
  for (const item of hydratedAll) {
    const nextStatus = resolveGoalAutoStatus(item.goal, item.overallProgress);
    if (nextStatus !== item.goal.status) {
      statusChanges.set(item.goal.id, nextStatus);
    }
  }

  if (statusChanges.size === 0) {
    return false;
  }

  const updatedAllGoals = allGoals.map((goal) => {
    const nextStatus = statusChanges.get(goal.id);
    return nextStatus ? { ...goal, status: nextStatus } : goal;
  });
  await goalRepo.writeGoals(vaultRoot, updatedAllGoals);
  return true;
}

export function createGoalStatusSyncer(
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  clock?: ClockPort,
): GoalStatusSyncPort {
  return {
    async syncForVault(vaultRoot: string): Promise<void> {
      await syncGoalStatusesForVault(
        vaultRoot,
        goalRepo,
        habitRepo,
        stateRepo,
        clock?.todayDateKey(),
      );
    },
  };
}
