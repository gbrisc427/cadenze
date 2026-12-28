import {
  HabitDefinitionSchema,
  HabitUpdateRequestSchema,
  type HabitDefinition,
  type HabitUpdateRequest,
} from '@cadenze/shared';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function updateHabit(
  rawRequest: HabitUpdateRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
): Promise<HabitDefinition> {
  const request = HabitUpdateRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const existing = await habitRepo.readHabits(vaultRoot);
  const idx = existing.findIndex((habit) => habit.id === request.id);
  if (idx === -1) {
    throw new Error(`HABIT_NOT_FOUND: ${request.id}`);
  }

  const current = existing[idx]!;
  const nextModality = request.modality ?? current.modality;
  const updated = HabitDefinitionSchema.parse({
    ...current,
    name: request.name ?? current.name,
    modality: nextModality,
    recurrence: request.recurrence ?? current.recurrence,
    targetThreshold:
      nextModality === 'BOOLEAN' ? 1 : (request.targetThreshold ?? current.targetThreshold),
    unit:
      request.unit === null ? undefined : request.unit !== undefined ? request.unit : current.unit,
    heatmapRange: request.heatmapRange ?? current.heatmapRange,
    archived: request.archived ?? current.archived,
  });

  const nextList = [...existing];
  nextList[idx] = updated;
  await habitRepo.writeHabits(vaultRoot, nextList);
  return updated;
}
