import type { HabitDefinition, HabitMonthlyBucket } from '@cadenze/shared';

export interface HabitCatalogPort {
  readHabits(vaultRoot: string): Promise<HabitDefinition[]>;
  writeHabits(vaultRoot: string, habits: HabitDefinition[]): Promise<void>;
}

export interface HabitBucketPort {
  readMonthlyBucket(vaultRoot: string, month: string): Promise<HabitMonthlyBucket | null>;
  writeMonthlyBucket(vaultRoot: string, bucket: HabitMonthlyBucket): Promise<void>;
  listBucketMonths(vaultRoot: string): Promise<string[]>;
  purgeHabitFromAllBuckets(vaultRoot: string, habitId: string): Promise<void>;
}

export interface HabitRepositoryPort extends HabitCatalogPort, HabitBucketPort {}
