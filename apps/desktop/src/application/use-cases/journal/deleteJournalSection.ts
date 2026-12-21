import {
  JournalDeleteSectionRequestSchema,
  type JournalDayResult,
  type JournalDeleteSectionRequest,
} from '@cadenze/shared';
import { deleteJournalSection as removeSectionFromMarkdown } from '../../../domain/journal/continuousJournalParser';
import {
  assertJournalDateEditable,
  getTodayDateKey,
} from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, JournalStoragePort } from '../../ports';
import { requireActiveVault, syncDayToDiskAndIndex } from './helpers';

export async function deleteJournalSection(
  rawRequest: JournalDeleteSectionRequest,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
  now: Date = new Date(),
): Promise<JournalDayResult> {
  const request = JournalDeleteSectionRequestSchema.parse(rawRequest);
  assertJournalDateEditable(request.date, getTodayDateKey(now), request.allowPastEdit);
  const vaultRoot = await requireActiveVault(appStatePort);
  const rawMarkdown = (await journalStorage.readRawDay(vaultRoot, request.date)) ?? '';

  const updatedMarkdown = removeSectionFromMarkdown(rawMarkdown, request.sectionIndex);
  return syncDayToDiskAndIndex(vaultRoot, request.date, updatedMarkdown, journalStorage, now);
}
