import { HabitIdRequestSchema, type HabitIdRequest } from '@cadenze/shared';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

/**
 * Elimina definitivamente la definicion del habito y purga todos sus registros en los buckets mensuales.
 */
export async function deleteHabit(
  rawRequest: HabitIdRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
): Promise<void> {
  const { id } = HabitIdRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const existing = await habitRepo.readHabits(vaultRoot);
  const filtered = existing.filter((habit) => habit.id !== id);
  if (filtered.length === existing.length) {
    throw new Error(`HABIT_NOT_FOUND: ${id}`);
  }

  await habitRepo.writeHabits(vaultRoot, filtered);
  await habitRepo.purgeHabitFromAllBuckets(vaultRoot, id);
}
