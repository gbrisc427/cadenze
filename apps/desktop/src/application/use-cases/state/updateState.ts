import {
  StateDefinitionSchema,
  StateUpdateRequestSchema,
  type StateDefinition,
  type StateUpdateRequest,
} from '@cadenze/shared';
import { assertStateScaleValid } from '../../../domain/state/stateRules';
import type { AppStatePort, StateRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function updateState(
  rawRequest: StateUpdateRequest,
  appStatePort: AppStatePort,
  stateRepo: StateRepositoryPort,
): Promise<StateDefinition> {
  const request = StateUpdateRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const existing = await stateRepo.readStates(vaultRoot);
  const idx = existing.findIndex((state) => state.id === request.id);
  if (idx === -1) {
    throw new Error(`STATE_NOT_FOUND: ${request.id}`);
  }

  const current = existing[idx]!;
  const nextMin = request.minScale ?? current.minScale;
  const nextMax = request.maxScale ?? current.maxScale;
  assertStateScaleValid(nextMin, nextMax);

  const updated = StateDefinitionSchema.parse({
    ...current,
    name: request.name ?? current.name,
    minScale: nextMin,
    maxScale: nextMax,
    decimalPlaces: request.decimalPlaces ?? current.decimalPlaces,
    unit:
      request.unit === null ? undefined : request.unit !== undefined ? request.unit : current.unit,
    chartRange: request.chartRange ?? current.chartRange,
    archived: request.archived ?? current.archived,
  });

  const nextList = [...existing];
  nextList[idx] = updated;
  await stateRepo.writeStates(vaultRoot, nextList);
  return updated;
}
