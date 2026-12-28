import { HabitListRequestSchema, type HabitDefinition, type HabitListRequest } from '@cadenze/shared';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function listHabits(
  rawRequest: HabitListRequest | undefined,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
): Promise<HabitDefinition[]> {
  const request = HabitListRequestSchema.parse(rawRequest ?? {});
  const vaultRoot = await requireActiveVault(appStatePort);
  const all = await habitRepo.readHabits(vaultRoot);
  return request.includeArchived ? all : all.filter((habit) => !habit.archived);
}
