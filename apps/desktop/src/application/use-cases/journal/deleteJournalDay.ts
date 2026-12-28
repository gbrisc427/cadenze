import { DateKeySchema } from '@cadenze/shared';
import type { AppStatePort, JournalStoragePort } from '../../ports';
import { requireActiveVault } from './helpers';

/**
 * Elimina el archivo diario Markdown de una fecha y purga su entrada
 * del indice mensual `.cadenze/journal-index/YYYY-MM.json`.
 */
export async function deleteJournalDay(
  rawDate: string,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
): Promise<void> {
  const date = DateKeySchema.parse(rawDate);
  const vaultRoot = await requireActiveVault(appStatePort);

  await journalStorage.deleteRawDay(vaultRoot, date);

  const month = date.slice(0, 7);
  const existingIndex = await journalStorage.readMonthlyIndex(vaultRoot, month);
  if (existingIndex && existingIndex.days[date]) {
    delete existingIndex.days[date];
    await journalStorage.writeMonthlyIndex(vaultRoot, existingIndex);
  }
}
