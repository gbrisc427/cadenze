import { HabitIdRequestSchema, type HabitDefinition, type HabitIdRequest } from '@cadenze/shared';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { updateHabit } from './updateHabit';

/**
 * Archiva el habito ocultandolo del panel diario y conservando intactos todos sus buckets historicos.
 */
export async function archiveHabit(
  rawRequest: HabitIdRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
): Promise<HabitDefinition> {
  const { id } = HabitIdRequestSchema.parse(rawRequest);
  return updateHabit({ id, archived: true }, appStatePort, habitRepo);
}
