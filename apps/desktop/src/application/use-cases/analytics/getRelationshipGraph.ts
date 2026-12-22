import type { JournalMonthlyIndex, RelationshipGraphResult } from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  JournalStoragePort,
  StateRepositoryPort,
} from '../../ports';
import { buildRelationshipGraph } from '../../../domain/analytics/analyticsAggregator';
import { requireActiveVaultPath } from '../goal/helpers';

export async function getRelationshipGraph(
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  goalRepo: GoalRepositoryPort,
  journalStorage: JournalStoragePort,
): Promise<RelationshipGraphResult> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);

  const [habits, states, goals, indexMonths] = await Promise.all([
    habitRepo.readHabits(vaultRoot),
    stateRepo.readStates(vaultRoot),
    goalRepo.readGoals(vaultRoot),
    journalStorage.listMonthlyIndexMonths(vaultRoot),
  ]);

  const journalIndices: JournalMonthlyIndex[] = [];
  for (const month of indexMonths) {
    const index = await journalStorage.readMonthlyIndex(vaultRoot, month);
    if (index) {
      journalIndices.push(index);
    }
  }

  return buildRelationshipGraph({
    habits,
    states,
    goals,
    journalIndices,
  });
}
