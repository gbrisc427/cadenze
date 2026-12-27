import type { ReferenceableEntity } from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitCatalogPort,
  StateCatalogPort,
} from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';

/**
 * Lista todas las entidades referenciables mediante wikilinks (`[[tipo:uuid|Nombre]]`),
 * aplicando los filtros de dominio (sin hábitos/estados archivados ni metas abandonadas).
 */
export async function listReferenceables(
  appStatePort: AppStatePort,
  habitCatalog: HabitCatalogPort,
  stateCatalog: StateCatalogPort,
  goalRepo: GoalRepositoryPort,
): Promise<ReferenceableEntity[]> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const [habits, states, goals] = await Promise.all([
    habitCatalog.readHabits(vaultRoot),
    stateCatalog.readStates(vaultRoot),
    goalRepo.readGoals(vaultRoot),
  ]);

  const entities: ReferenceableEntity[] = [];
  for (const habit of habits) {
    if (!habit.archived) {
      entities.push({ id: habit.id, type: 'habit', name: habit.name });
    }
  }
  for (const state of states) {
    if (!state.archived) {
      entities.push({ id: state.id, type: 'state', name: state.name });
    }
  }
  for (const goal of goals) {
    if (goal.status !== 'ABANDONED') {
      entities.push({ id: goal.id, type: 'goal', name: goal.title });
    }
  }

  return entities;
}
