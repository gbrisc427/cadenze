import { StateListRequestSchema, type StateDefinition, type StateListRequest } from '@cadenze/shared';
import type { AppStatePort, StateRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function listStates(
  rawRequest: StateListRequest | undefined,
  appStatePort: AppStatePort,
  stateRepo: StateRepositoryPort,
): Promise<StateDefinition[]> {
  const request = StateListRequestSchema.parse(rawRequest ?? {});
  const vaultRoot = await requireActiveVault(appStatePort);
  const all = await stateRepo.readStates(vaultRoot);
  return request.includeArchived ? all : all.filter((state) => !state.archived);
}
