import { readdir, readFile, rmdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import {
  DateKeySchema,
  JournalMonthlyIndexSchema,
  type JournalMonthlyIndex,
} from '@cadenze/shared';
import type { JournalStoragePort } from '../../application/ports';
import { buildJournalRelativePath, VAULT_PATHS } from '../../domain/shared/vaultLayout';
import { atomicWriteFile } from './atomicWrite';
import { MonthlyBucketStore } from './monthlyBucketStore';
import { resolveSafeVaultPath } from './vaultPathGuard';

const JOURNAL_FILE_REGEX = /^(\d{4}-\d{2}-\d{2})\.md$/;

function isEnoent(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === 'ENOENT';
}

export class JournalFsAdapter implements JournalStoragePort {
  private readonly indices = new MonthlyBucketStore<JournalMonthlyIndex>({
    directory: VAULT_PATHS.JOURNAL_INDEX_DIR,
    schema: JournalMonthlyIndexSchema,
    getRecordsMap: (index) => index.days,
    setRecordsMap: (index, nextMap) => ({
      month: index.month,
      days: nextMap as JournalMonthlyIndex['days'],
    }),
  });

  private validatedDayPath(date: string): string {
    const validDate = DateKeySchema.parse(date);
    return buildJournalRelativePath(validDate);
  }

  async readRawDay(vaultRoot: string, date: string): Promise<string | null> {
    const filePath = resolveSafeVaultPath(vaultRoot, this.validatedDayPath(date));
    try {
      return await readFile(filePath, 'utf8');
    } catch (error) {
      if (isEnoent(error)) {
        return null;
      }
      throw error;
    }
  }

  async writeRawDay(vaultRoot: string, date: string, rawMarkdown: string): Promise<void> {
    await atomicWriteFile(vaultRoot, this.validatedDayPath(date), rawMarkdown);
  }

  async deleteRawDay(vaultRoot: string, date: string): Promise<boolean> {
    const filePath = resolveSafeVaultPath(vaultRoot, this.validatedDayPath(date));
    try {
      await unlink(filePath);
    } catch (error) {
      if (isEnoent(error)) {
        return false;
      }
      throw error;
    }

    const journalsRoot = resolveSafeVaultPath(vaultRoot, VAULT_PATHS.JOURNALS_DIR);
    const journalsPrefix = journalsRoot.endsWith(path.sep)
      ? journalsRoot
      : `${journalsRoot}${path.sep}`;

    const monthDir = path.dirname(filePath);
    const yearDir = path.dirname(monthDir);
    for (const dir of [monthDir, yearDir]) {
      if (!dir.startsWith(journalsPrefix)) {
        continue;
      }
      try {
        await rmdir(dir);
      } catch {
        // Directory not empty or already removed
      }
    }

    return true;
  }

  async listJournalDates(vaultRoot: string): Promise<string[]> {
    const journalsDir = resolveSafeVaultPath(vaultRoot, VAULT_PATHS.JOURNALS_DIR);
    let yearEntries;
    try {
      yearEntries = await readdir(journalsDir, { withFileTypes: true });
    } catch (error) {
      if (isEnoent(error)) {
        return [];
      }
      throw error;
    }

    const dates: string[] = [];
    for (const yearEntry of yearEntries) {
      if (!yearEntry.isDirectory() || !/^\d{4}$/.test(yearEntry.name)) continue;
      const yearDir = path.join(journalsDir, yearEntry.name);
      const monthEntries = await readdir(yearDir, { withFileTypes: true });

      for (const monthEntry of monthEntries) {
        if (!monthEntry.isDirectory() || !/^\d{2}$/.test(monthEntry.name)) continue;
        const monthDir = path.join(yearDir, monthEntry.name);
        const files = await readdir(monthDir, { withFileTypes: true });

        for (const file of files) {
          if (!file.isFile()) continue;
          const match = JOURNAL_FILE_REGEX.exec(file.name);
          if (match?.[1]) {
            dates.push(match[1]);
          }
        }
      }
    }

    return dates.sort((a, b) => b.localeCompare(a));
  }

  async readMonthlyIndex(vaultRoot: string, month: string): Promise<JournalMonthlyIndex | null> {
    return this.indices.readBucket(vaultRoot, month);
  }

  async writeMonthlyIndex(vaultRoot: string, index: JournalMonthlyIndex): Promise<void> {
    await this.indices.writeBucket(vaultRoot, index);
  }

  async listMonthlyIndexMonths(vaultRoot: string): Promise<string[]> {
    return this.indices.listMonths(vaultRoot);
  }
}
