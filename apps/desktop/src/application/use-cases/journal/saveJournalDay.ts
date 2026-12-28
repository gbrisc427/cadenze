import {
  JournalSaveRequestSchema,
  type JournalDayResult,
  type JournalSaveRequest,
} from '@cadenze/shared';
import { assertJournalSizeLimit } from '../../../domain/journal/continuousJournalParser';
import {
  assertJournalDateEditable,
  getTodayDateKey,
} from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, JournalStoragePort } from '../../ports';
import { requireActiveVault, syncDayToDiskAndIndex } from './helpers';

export async function saveJournalDay(
  rawRequest: JournalSaveRequest,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
  now: Date = new Date(),
): Promise<JournalDayResult> {
  const request = JournalSaveRequestSchema.parse(rawRequest);
  assertJournalDateEditable(request.date, getTodayDateKey(now), request.allowPastEdit);
  assertJournalSizeLimit(request.rawMarkdown);

  const vaultRoot = await requireActiveVault(appStatePort);
  return syncDayToDiskAndIndex(vaultRoot, request.date, request.rawMarkdown, journalStorage, now);
}
