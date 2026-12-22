import type { GoalListRequest, GoalWithProgress } from '@cadenze/shared';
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
  const filtered = request?.status
    ? allGoals.filter((goal) => goal.status === request.status)
    : allGoals;

  const hydrated = await hydrateGoals(vaultRoot, filtered, habitRepo, stateRepo);
  return sortHydratedGoals(hydrated);
}
