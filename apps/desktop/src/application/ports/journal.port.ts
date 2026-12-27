import type { JournalMonthlyIndex } from '@cadenze/shared';

export interface JournalStoragePort {
  readRawDay(vaultRoot: string, date: string): Promise<string | null>;
  writeRawDay(vaultRoot: string, date: string, rawMarkdown: string): Promise<void>;
  deleteRawDay(vaultRoot: string, date: string): Promise<boolean>;
  listJournalDates(vaultRoot: string): Promise<string[]>;
  readMonthlyIndex(vaultRoot: string, month: string): Promise<JournalMonthlyIndex | null>;
  writeMonthlyIndex(vaultRoot: string, index: JournalMonthlyIndex): Promise<void>;
  listMonthlyIndexMonths(vaultRoot: string): Promise<string[]>;
}
