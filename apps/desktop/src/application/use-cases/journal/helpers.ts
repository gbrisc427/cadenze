import type {
  JournalDayResult,
  JournalDayIndexEntry,
  JournalMonthlyIndex,
  JournalSectionMeta,
} from '@cadenze/shared';
import {
  parseContinuousJournal,
  type ParsedJournalSection,
} from '../../../domain/journal/continuousJournalParser';
import { buildJournalRelativePath } from '../../../domain/shared/vaultLayout';
import type { IdGeneratorPort, JournalStoragePort } from '../../ports';
import { resolveNextUuid } from '../../shared/idFallback';
import { requireActiveVaultPath } from '../../shared/vaultSession';

export { buildJournalRelativePath };
export const requireActiveVault = requireActiveVaultPath;

function toSectionMetas(
  parsedSections: ReadonlyArray<ParsedJournalSection>,
  previousSections: ReadonlyArray<JournalSectionMeta>,
  idGenerator?: IdGeneratorPort,
): JournalSectionMeta[] {
  return parsedSections.map((section, idx) => {
    const previousSameTime =
      previousSections[idx]?.time === section.time ? previousSections[idx] : undefined;

    return {
      id: previousSameTime?.id ?? resolveNextUuid(idGenerator),
      index: idx,
      time: section.time,
      title: section.title,
      tags: section.tags,
      linkedHabitIds: section.linkedHabitIds,
      linkedStateIds: section.linkedStateIds,
      linkedGoalIds: section.linkedGoalIds,
      charCount: section.charCount,
    };
  });
}

export function buildIndexEntryFromSections(
  parsedSections: ReadonlyArray<ParsedJournalSection>,
  updatedAt: string,
  idGenerator?: IdGeneratorPort,
  previousSections: ReadonlyArray<JournalSectionMeta> = [],
): JournalDayIndexEntry {
  return {
    updatedAt,
    sections: toSectionMetas(parsedSections, previousSections, idGenerator),
  };
}

export async function syncDayToDiskAndIndex(
  vaultRoot: string,
  date: string,
  rawMarkdown: string,
  journalStorage: JournalStoragePort,
  now: Date = new Date(),
  idGenerator?: IdGeneratorPort,
): Promise<JournalDayResult> {
  const parsed = parseContinuousJournal(rawMarkdown);
  const month = date.slice(0, 7);
  const updatedAt = now.toISOString();

  await journalStorage.writeRawDay(vaultRoot, date, parsed.normalizedMarkdown);

  const existingIndex: JournalMonthlyIndex = (await journalStorage.readMonthlyIndex(
    vaultRoot,
    month,
  )) ?? { month, days: {} };

  const previousSections = existingIndex.days[date]?.sections ?? [];
  const sectionMetas = toSectionMetas(parsed.sections, previousSections, idGenerator);

  if (sectionMetas.length === 0) {
    delete existingIndex.days[date];
  } else {
    existingIndex.days[date] = {
      updatedAt,
      sections: sectionMetas,
    };
  }

  await journalStorage.writeMonthlyIndex(vaultRoot, existingIndex);

  return {
    date,
    rawMarkdown: parsed.normalizedMarkdown,
    sections: sectionMetas,
    exists: sectionMetas.length > 0,
    wasRefactored: parsed.wasRefactored,
    updatedAt,
  };
}
