import type { ReferenceableEntity } from '@cadenze/shared';
import type { AppStatePort, JournalStoragePort } from '../../ports';
import { requireActiveVault } from './helpers';

export async function listReferenceables(
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
): Promise<ReferenceableEntity[]> {
  const vaultRoot = await requireActiveVault(appStatePort);
  return journalStorage.readReferenceableCatalogs(vaultRoot);
}
