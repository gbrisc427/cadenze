import { StateIdRequestSchema, type StateIdRequest } from '@cadenze/shared';
import type { AppStatePort, GoalStatusSyncPort, StateRepositoryPort } from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';

export async function deleteState(
  rawRequest: StateIdRequest,
  appStatePort: AppStatePort,
  stateRepo: StateRepositoryPort,
  goalStatusSync?: GoalStatusSyncPort,
): Promise<void> {
  const { id } = StateIdRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const existing = await stateRepo.readStates(vaultRoot);
  const filtered = existing.filter((state) => state.id !== id);
  if (filtered.length === existing.length) {
    throw new Error(`STATE_NOT_FOUND: ${id}`);
  }

  await stateRepo.writeStates(vaultRoot, filtered);
  await stateRepo.purgeStateFromAllBuckets(vaultRoot, id);
  if (goalStatusSync) {
    await goalStatusSync.syncForVault(vaultRoot);
  }
}
