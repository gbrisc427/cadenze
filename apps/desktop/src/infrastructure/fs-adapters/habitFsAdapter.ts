import { z } from 'zod';
import {
  HabitDefinitionSchema,
  HabitMonthlyBucketSchema,
  type HabitDefinition,
  type HabitMonthlyBucket,
} from '@cadenze/shared';
import type { HabitRepositoryPort } from '../../application/ports';
import { VAULT_PATHS } from '../../domain/shared/vaultLayout';
import { readValidatedVaultJson, writeValidatedVaultJson } from './jsonFileStore';
import { MonthlyBucketStore } from './monthlyBucketStore';

const HabitCatalogSchema = z.array(HabitDefinitionSchema);

export class HabitFsAdapter implements HabitRepositoryPort {
  private readonly buckets = new MonthlyBucketStore<HabitMonthlyBucket>({
    directory: VAULT_PATHS.HABIT_LOGS_DIR,
    schema: HabitMonthlyBucketSchema,
    getRecordsMap: (bucket) => bucket.habits,
    setRecordsMap: (bucket, nextMap) => ({
      month: bucket.month,
      habits: nextMap as HabitMonthlyBucket['habits'],
    }),
  });

  async readHabits(vaultRoot: string): Promise<HabitDefinition[]> {
    return readValidatedVaultJson(vaultRoot, VAULT_PATHS.HABITS, HabitCatalogSchema, []);
  }

  async writeHabits(vaultRoot: string, habits: HabitDefinition[]): Promise<void> {
    await writeValidatedVaultJson(vaultRoot, VAULT_PATHS.HABITS, HabitCatalogSchema, habits);
  }

  async readMonthlyBucket(vaultRoot: string, month: string): Promise<HabitMonthlyBucket | null> {
    return this.buckets.readBucket(vaultRoot, month);
  }

  async writeMonthlyBucket(vaultRoot: string, bucket: HabitMonthlyBucket): Promise<void> {
    await this.buckets.writeBucket(vaultRoot, bucket);
  }

  async listBucketMonths(vaultRoot: string): Promise<string[]> {
    return this.buckets.listMonths(vaultRoot);
  }

  async purgeHabitFromAllBuckets(vaultRoot: string, habitId: string): Promise<void> {
    await this.buckets.purgeEntityKey(vaultRoot, habitId);
  }
}
