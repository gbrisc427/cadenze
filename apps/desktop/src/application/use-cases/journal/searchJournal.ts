import {
  JournalSearchRequestSchema,
  type JournalSearchHit,
  type JournalSearchRequest,
} from '@cadenze/shared';
import {
  searchParsedSections,
  type SearchableJournalDay,
} from '../../../domain/journal/journalSearch';
import type { AppStatePort, JournalStoragePort } from '../../ports';
import { requireActiveVault } from './helpers';

export async function searchJournal(
  rawRequest: JournalSearchRequest,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
): Promise<JournalSearchHit[]> {
  const request = JournalSearchRequestSchema.parse(rawRequest);
  if (!request.query.trim()) {
    return [];
  }

  const vaultRoot = await requireActiveVault(appStatePort);
  const dates = await journalStorage.listJournalDates(vaultRoot);
  const days: SearchableJournalDay[] = [];

  for (const date of dates) {
    const rawMarkdown = await journalStorage.readRawDay(vaultRoot, date);
    if (rawMarkdown !== null) {
      days.push({ date, rawMarkdown });
    }
  }

  return searchParsedSections(days, request);
}
