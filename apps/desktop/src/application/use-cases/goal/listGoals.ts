import type { GoalListRequest, GoalWithProgress } from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import { hydrateGoals, requireActiveVaultPath, sortHydratedGoals } from './helpers';

/**
 * Consulta de lectura pura de metas (CQS): nunca ejecuta escrituras en disco.
 * La sincronización automática de estados se dispara en las mutaciones de hábitos,
 * estados y metas mediante `GoalStatusSyncPort`.
 */
export async function listGoals(
  request: GoalListRequest,
  appStatePort: AppStatePort,
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  referenceDate?: string,
): Promise<GoalWithProgress[]> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const allGoals = await goalRepo.readGoals(vaultRoot);
  const hydratedAll = await hydrateGoals(vaultRoot, allGoals, habitRepo, stateRepo, referenceDate);

  const filtered = request?.status
    ? hydratedAll.filter((item) => item.goal.status === request.status)
    : hydratedAll;

  return sortHydratedGoals(filtered);
}
