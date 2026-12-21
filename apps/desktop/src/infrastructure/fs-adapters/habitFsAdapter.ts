import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import {
  HabitDefinitionSchema,
  HabitMonthlyBucketSchema,
  type HabitDefinition,
  type HabitMonthlyBucket,
} from '@cadenze/shared';
import type { HabitRepositoryPort } from '../../application/ports';
import { resolveSafeVaultPath } from '../../domain/shared/vaultPathGuard';
import { atomicWriteFile } from './atomicWrite';

const HABITS_FILE = '.cadenze/habits.json';
const HABIT_LOGS_DIR = '.cadenze/habit-logs';
const MONTH_FILE_REGEX = /^(\d{4}-\d{2})\.json$/;

export class HabitFsAdapter implements HabitRepositoryPort {
  async readHabits(vaultRoot: string): Promise<HabitDefinition[]> {
    const filePath = resolveSafeVaultPath(vaultRoot, HABITS_FILE);
    if (!existsSync(filePath)) {
      return [];
    }

    const raw = await readFile(filePath, 'utf8');
    return HabitDefinitionSchema.array().parse(JSON.parse(raw));
  }

  async writeHabits(vaultRoot: string, habits: HabitDefinition[]): Promise<void> {
    const validated = HabitDefinitionSchema.array().parse(habits);
    await atomicWriteFile(vaultRoot, HABITS_FILE, `${JSON.stringify(validated, null, 2)}\n`);
  }

  async readMonthlyBucket(vaultRoot: string, month: string): Promise<HabitMonthlyBucket | null> {
    const filePath = resolveSafeVaultPath(vaultRoot, `${HABIT_LOGS_DIR}/${month}.json`);
    if (!existsSync(filePath)) {
      return null;
    }

    const raw = await readFile(filePath, 'utf8');
    return HabitMonthlyBucketSchema.parse(JSON.parse(raw));
  }

  async writeMonthlyBucket(vaultRoot: string, bucket: HabitMonthlyBucket): Promise<void> {
    const validated = HabitMonthlyBucketSchema.parse(bucket);
    await atomicWriteFile(
      vaultRoot,
      `${HABIT_LOGS_DIR}/${validated.month}.json`,
      `${JSON.stringify(validated, null, 2)}\n`,
    );
  }

  async listBucketMonths(vaultRoot: string): Promise<string[]> {
    const dirPath = resolveSafeVaultPath(vaultRoot, HABIT_LOGS_DIR);
    if (!existsSync(dirPath)) {
      return [];
    }

    const entries = await readdir(dirPath, { withFileTypes: true });
    const months: string[] = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const match = entry.name.match(MONTH_FILE_REGEX);
      if (match?.[1]) {
        months.push(match[1]);
      }
    }
    return months.sort((a, b) => a.localeCompare(b));
  }

  async purgeHabitFromAllBuckets(vaultRoot: string, habitId: string): Promise<void> {
    const months = await this.listBucketMonths(vaultRoot);
    for (const month of months) {
      const bucket = await this.readMonthlyBucket(vaultRoot, month);
      if (!bucket || !(habitId in bucket.habits)) continue;

      delete bucket.habits[habitId];
      await this.writeMonthlyBucket(vaultRoot, bucket);
    }
  }
}
