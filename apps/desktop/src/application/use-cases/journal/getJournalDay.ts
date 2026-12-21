import { DateKeySchema, type JournalDayResult } from '@cadenze/shared';
import { parseContinuousJournal } from '../../../domain/journal/continuousJournalParser';
import {
  assertJournalDateNotFuture,
  getTodayDateKey,
} from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, JournalStoragePort } from '../../ports';
import { requireActiveVault, syncDayToDiskAndIndex } from './helpers';

/**
 * Carga la entrada diaria `.md`. Si detecta contenido externo por encima del primer
 * separador (`wasRefactored === true`), refactoriza el fichero y actualiza el indice mensual.
 */
export async function getJournalDay(
  rawDate: string,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
  now: Date = new Date(),
): Promise<JournalDayResult> {
  const date = DateKeySchema.parse(rawDate);
  assertJournalDateNotFuture(date, getTodayDateKey(now));
  const vaultRoot = await requireActiveVault(appStatePort);
  const rawMarkdown = await journalStorage.readRawDay(vaultRoot, date);

  if (rawMarkdown === null) {
    return {
      date,
      rawMarkdown: '',
      sections: [],
      exists: false,
      wasRefactored: false,
      updatedAt: null,
    };
  }

  const parsed = parseContinuousJournal(rawMarkdown);
  if (parsed.wasRefactored) {
    return syncDayToDiskAndIndex(vaultRoot, date, rawMarkdown, journalStorage, now);
  }

  const month = date.slice(0, 7);
  const monthlyIndex = await journalStorage.readMonthlyIndex(vaultRoot, month);
  const existingEntry = monthlyIndex?.days[date];

  if (!existingEntry && parsed.sections.length > 0) {
    return syncDayToDiskAndIndex(vaultRoot, date, rawMarkdown, journalStorage, now);
  }

  const sections =
    existingEntry && existingEntry.sections.length === parsed.sections.length
      ? existingEntry.sections
      : (await syncDayToDiskAndIndex(vaultRoot, date, rawMarkdown, journalStorage, now)).sections;

  return {
    date,
    rawMarkdown: parsed.normalizedMarkdown,
    sections,
    exists: parsed.sections.length > 0,
    wasRefactored: false,
    updatedAt: existingEntry?.updatedAt ?? null,
  };
}
