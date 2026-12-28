import type { AppStatePort, JournalStoragePort } from '../../ports';
import { requireActiveVault } from './helpers';

export async function listJournalDates(
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
): Promise<string[]> {
  const vaultRoot = await requireActiveVault(appStatePort);
  return journalStorage.listJournalDates(vaultRoot);
}
