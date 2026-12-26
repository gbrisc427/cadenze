import { existsSync } from 'node:fs';
import { readdir, readFile, rmdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import {
  GoalDefinitionSchema,
  HabitDefinitionSchema,
  JournalMonthlyIndexSchema,
  StateDefinitionSchema,
  type JournalMonthlyIndex,
  type ReferenceableEntity,
} from '@cadenze/shared';
import type { JournalStoragePort } from '../../application/ports';
import { buildJournalRelativePath } from '../../application/use-cases/journal/helpers';
import { resolveSafeVaultPath } from '../../domain/shared/vaultPathGuard';
import { atomicWriteFile } from './atomicWrite';

const DATE_FILE_REGEX = /^(\d{4}-\d{2}-\d{2})\.md$/;

export class JournalFsAdapter implements JournalStoragePort {
  async readRawDay(vaultRoot: string, date: string): Promise<string | null> {
    const filePath = resolveSafeVaultPath(vaultRoot, buildJournalRelativePath(date));
    if (!existsSync(filePath)) {
      return null;
    }
    return readFile(filePath, 'utf8');
  }

  async writeRawDay(vaultRoot: string, date: string, rawMarkdown: string): Promise<void> {
    await atomicWriteFile(vaultRoot, buildJournalRelativePath(date), rawMarkdown);
  }

  async deleteRawDay(vaultRoot: string, date: string): Promise<boolean> {
    const filePath = resolveSafeVaultPath(vaultRoot, buildJournalRelativePath(date));
    if (!existsSync(filePath)) {
      return false;
    }

    await unlink(filePath);

    // Clean up empty MM and YYYY folders without risking deletion failures
    const monthDir = path.dirname(filePath);
    const yearDir = path.dirname(monthDir);
    for (const dir of [monthDir, yearDir]) {
      try {
        const remaining = await readdir(dir);
        if (remaining.length === 0) {
          await rmdir(dir);
        }
      } catch {
        break;
      }
    }

    return true;
  }

  async listJournalDates(vaultRoot: string): Promise<string[]> {
    const journalsRoot = resolveSafeVaultPath(vaultRoot, 'journals');
    if (!existsSync(journalsRoot)) {
      return [];
    }

    const dates: string[] = [];
    const years = await readdir(journalsRoot, { withFileTypes: true });
    for (const yearEntry of years) {
      if (!yearEntry.isDirectory() || !/^\d{4}$/.test(yearEntry.name)) continue;

      const yearRel = `journals/${yearEntry.name}`;
      const months = await readdir(resolveSafeVaultPath(vaultRoot, yearRel), {
        withFileTypes: true,
      });

      for (const monthEntry of months) {
        if (!monthEntry.isDirectory() || !/^\d{2}$/.test(monthEntry.name)) continue;

        const monthRel = `${yearRel}/${monthEntry.name}`;
        const files = await readdir(resolveSafeVaultPath(vaultRoot, monthRel), {
          withFileTypes: true,
        });

        for (const fileEntry of files) {
          if (!fileEntry.isFile()) continue;
          const match = fileEntry.name.match(DATE_FILE_REGEX);
          if (match?.[1]) {
            dates.push(match[1]);
          }
        }
      }
    }

    return dates.sort((a, b) => b.localeCompare(a));
  }

  async readMonthlyIndex(vaultRoot: string, month: string): Promise<JournalMonthlyIndex | null> {
    const indexPath = resolveSafeVaultPath(vaultRoot, `.cadenze/journal-index/${month}.json`);
    if (!existsSync(indexPath)) {
      return null;
    }

    const raw = await readFile(indexPath, 'utf8');
    return JournalMonthlyIndexSchema.parse(JSON.parse(raw));
  }

  async writeMonthlyIndex(vaultRoot: string, index: JournalMonthlyIndex): Promise<void> {
    const validated = JournalMonthlyIndexSchema.parse(index);
    await atomicWriteFile(
      vaultRoot,
      `.cadenze/journal-index/${validated.month}.json`,
      `${JSON.stringify(validated, null, 2)}\n`,
    );
  }

  async listMonthlyIndexMonths(vaultRoot: string): Promise<string[]> {
    const dirPath = resolveSafeVaultPath(vaultRoot, '.cadenze/journal-index');
    if (!existsSync(dirPath)) {
      return [];
    }

    const entries = await readdir(dirPath, { withFileTypes: true });
    const months: string[] = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const match = entry.name.match(/^(\d{4}-\d{2})\.json$/);
      if (match?.[1]) {
        months.push(match[1]);
      }
    }
    return months.sort((a, b) => a.localeCompare(b));
  }

  async readReferenceableCatalogs(vaultRoot: string): Promise<ReferenceableEntity[]> {
    const entities: ReferenceableEntity[] = [];

    const habitsPath = resolveSafeVaultPath(vaultRoot, '.cadenze/habits.json');
    if (existsSync(habitsPath)) {
      const parsed = HabitDefinitionSchema.array().safeParse(
        JSON.parse(await readFile(habitsPath, 'utf8')),
      );
      if (parsed.success) {
        for (const habit of parsed.data) {
          if (!habit.archived) {
            entities.push({ id: habit.id, type: 'habit', name: habit.name });
          }
        }
      }
    }

    const statesPath = resolveSafeVaultPath(vaultRoot, '.cadenze/states.json');
    if (existsSync(statesPath)) {
      const parsed = StateDefinitionSchema.array().safeParse(
        JSON.parse(await readFile(statesPath, 'utf8')),
      );
      if (parsed.success) {
        for (const state of parsed.data) {
          if (!state.archived) {
            entities.push({ id: state.id, type: 'state', name: state.name });
          }
        }
      }
    }

    const goalsPath = resolveSafeVaultPath(vaultRoot, '.cadenze/goals.json');
    if (existsSync(goalsPath)) {
      const parsed = GoalDefinitionSchema.array().safeParse(
        JSON.parse(await readFile(goalsPath, 'utf8')),
      );
      if (parsed.success) {
        for (const goal of parsed.data) {
          if (goal.status !== 'ABANDONED') {
            entities.push({ id: goal.id, type: 'goal', name: goal.title });
          }
        }
      }
    }

    return entities;
  }
}
