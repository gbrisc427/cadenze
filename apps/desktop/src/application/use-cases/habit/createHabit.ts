import { randomUUID } from 'node:crypto';
import {
  HabitCreateRequestSchema,
  HabitDefinitionSchema,
  type HabitCreateRequest,
  type HabitDefinition,
} from '@cadenze/shared';
import type { AppStatePort, HabitRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function createHabit(
  rawRequest: HabitCreateRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  now: Date = new Date(),
): Promise<HabitDefinition> {
  const request = HabitCreateRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const existing = await habitRepo.readHabits(vaultRoot);

  const defaultHeatmapRange =
    request.recurrence === 'MONTHLY'
      ? 'YEAR'
      : request.recurrence === 'WEEKLY'
        ? 'MONTH'
        : 'WEEK';

  const habit = HabitDefinitionSchema.parse({
    id: randomUUID(),
    name: request.name,
    modality: request.modality,
    recurrence: request.recurrence,
    targetThreshold: request.modality === 'BOOLEAN' ? 1 : request.targetThreshold,
    unit: request.unit || undefined,
    heatmapRange: defaultHeatmapRange,
    archived: false,
    createdAt: now.toISOString(),
  });

  await habitRepo.writeHabits(vaultRoot, [...existing, habit]);
  return habit;
}
