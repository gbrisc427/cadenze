import { HabitIdRequestSchema, type HabitIdRequest } from '@cadenze/shared';
import type { AppStatePort, GoalStatusSyncPort, HabitRepositoryPort } from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';

/**
 * Elimina definitivamente la definición del hábito y purga todos sus registros en los buckets mensuales.
 */
export async function deleteHabit(
  rawRequest: HabitIdRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  goalStatusSync?: GoalStatusSyncPort,
): Promise<void> {
  const { id } = HabitIdRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const existing = await habitRepo.readHabits(vaultRoot);
  const filtered = existing.filter((habit) => habit.id !== id);
  if (filtered.length === existing.length) {
    throw new Error(`HABIT_NOT_FOUND: ${id}`);
  }

  await habitRepo.writeHabits(vaultRoot, filtered);
  await habitRepo.purgeHabitFromAllBuckets(vaultRoot, id);
  if (goalStatusSync) {
    await goalStatusSync.syncForVault(vaultRoot);
  }
}
