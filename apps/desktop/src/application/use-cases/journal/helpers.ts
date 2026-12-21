import { randomUUID } from 'node:crypto';
import type {
  JournalDayResult,
  JournalMonthlyIndex,
  JournalSectionMeta,
} from '@cadenze/shared';
import {
  parseContinuousJournal,
  type ParsedJournalSection,
} from '../../../domain/journal/continuousJournalParser';
import type { AppStatePort, JournalStoragePort } from '../../ports';

export async function requireActiveVault(appStatePort: AppStatePort): Promise<string> {
  const appState = await appStatePort.readState();
  if (!appState.activeVaultPath) {
    throw new Error('NO_ACTIVE_VAULT');
  }
  return appState.activeVaultPath;
}

export function buildJournalRelativePath(date: string): string {
  const year = date.slice(0, 4);
  const month = date.slice(5, 7);
  return `journals/${year}/${month}/${date}.md`;
}

function toSectionMetas(
  parsedSections: ReadonlyArray<ParsedJournalSection>,
  previousSections: ReadonlyArray<JournalSectionMeta>,
): JournalSectionMeta[] {
  return parsedSections.map((section, idx) => {
    const previousSameTime =
      previousSections[idx]?.time === section.time ? previousSections[idx] : undefined;

    return {
      id: previousSameTime?.id ?? randomUUID(),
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

export async function syncDayToDiskAndIndex(
  vaultRoot: string,
  date: string,
  rawMarkdown: string,
  journalStorage: JournalStoragePort,
  now: Date = new Date(),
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
  const sectionMetas = toSectionMetas(parsed.sections, previousSections);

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
