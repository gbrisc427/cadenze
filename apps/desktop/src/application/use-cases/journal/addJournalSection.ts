import {
  DEFAULT_SECTION_SEPARATOR,
  JournalAddSectionRequestSchema,
  type JournalAddSectionRequest,
  type JournalDayResult,
} from '@cadenze/shared';
import {
  appendJournalSection,
  formatTimeHHmm,
} from '../../../domain/journal/continuousJournalParser';
import {
  assertJournalDateEditable,
  getTodayDateKey,
} from '../../../domain/journal/journalDatePolicy';
import type { AppStatePort, ConfigPort, JournalStoragePort } from '../../ports';
import { requireActiveVault, syncDayToDiskAndIndex } from './helpers';

export async function addJournalSection(
  rawRequest: JournalAddSectionRequest,
  appStatePort: AppStatePort,
  configPort: ConfigPort,
  journalStorage: JournalStoragePort,
  now: Date = new Date(),
): Promise<JournalDayResult> {
  const request = JournalAddSectionRequestSchema.parse(rawRequest);
  assertJournalDateEditable(request.date, getTodayDateKey(now), request.allowPastEdit);
  const vaultRoot = await requireActiveVault(appStatePort);
  const config = await configPort.readConfig(vaultRoot);

  const baseMarkdown =
    request.rawMarkdown !== undefined
      ? request.rawMarkdown
      : ((await journalStorage.readRawDay(vaultRoot, request.date)) ?? '');
  const time = request.time ?? formatTimeHHmm(now);
  const separator = config?.sectionSeparator ?? DEFAULT_SECTION_SEPARATOR;

  const updatedMarkdown = appendJournalSection(baseMarkdown, time, separator);
  return syncDayToDiskAndIndex(vaultRoot, request.date, updatedMarkdown, journalStorage, now);
}
