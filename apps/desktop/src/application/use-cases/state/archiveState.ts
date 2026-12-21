import { StateIdRequestSchema, type StateDefinition, type StateIdRequest } from '@cadenze/shared';
import type { AppStatePort, StateRepositoryPort } from '../../ports';
import { updateState } from './updateState';

export async function archiveState(
  rawRequest: StateIdRequest,
  appStatePort: AppStatePort,
  stateRepo: StateRepositoryPort,
): Promise<StateDefinition> {
  const { id } = StateIdRequestSchema.parse(rawRequest);
  return updateState({ id, archived: true }, appStatePort, stateRepo);
}
