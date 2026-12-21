import { randomUUID } from 'node:crypto';
import {
  StateCreateRequestSchema,
  StateDefinitionSchema,
  type StateCreateRequest,
  type StateDefinition,
} from '@cadenze/shared';
import { assertStateScaleValid } from '../../../domain/state/stateRules';
import type { AppStatePort, StateRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function createState(
  rawRequest: StateCreateRequest,
  appStatePort: AppStatePort,
  stateRepo: StateRepositoryPort,
  now: Date = new Date(),
): Promise<StateDefinition> {
  const request = StateCreateRequestSchema.parse(rawRequest);
  assertStateScaleValid(request.minScale, request.maxScale);

  const vaultRoot = await requireActiveVault(appStatePort);
  const existing = await stateRepo.readStates(vaultRoot);

  const state = StateDefinitionSchema.parse({
    id: randomUUID(),
    name: request.name,
    minScale: request.minScale,
    maxScale: request.maxScale,
    decimalPlaces: request.decimalPlaces,
    unit: request.unit || undefined,
    archived: false,
    createdAt: now.toISOString(),
  });

  await stateRepo.writeStates(vaultRoot, [...existing, state]);
  return state;
}
