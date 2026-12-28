import { readdir } from 'node:fs/promises';
import { MonthKeySchema } from '@cadenze/shared';
import type { z } from 'zod';
import { readValidatedVaultJson, writeValidatedVaultJson } from './jsonFileStore';
import { resolveSafeVaultPath } from './vaultPathGuard';

const MONTH_FILE_REGEX = /^(\d{4}-\d{2})\.json$/;

export interface MonthlyBucketStoreConfig<TBucket extends { month: string }> {
  directory: string;
  schema: z.ZodType<TBucket, z.ZodTypeDef, unknown>;
  getRecordsMap: (bucket: TBucket) => Record<string, unknown>;
  setRecordsMap: (bucket: TBucket, nextMap: Record<string, unknown>) => TBucket;
}

/**
 * Almacén genérico de buckets mensuales JSON (Bucket Pattern) con validación
 * estricta de `MonthKeySchema` para impedir traversal intra-bóveda.
 */
export class MonthlyBucketStore<TBucket extends { month: string }> {
  constructor(private readonly config: MonthlyBucketStoreConfig<TBucket>) {}

  private buildMonthPath(month: string): string {
    const validMonth = MonthKeySchema.parse(month);
    return `${this.config.directory}/${validMonth}.json`;
  }

  async readBucket(vaultRoot: string, month: string): Promise<TBucket | null> {
    return readValidatedVaultJson<TBucket | null>(
      vaultRoot,
      this.buildMonthPath(month),
      this.config.schema.nullable(),
      null,
    );
  }

  async writeBucket(vaultRoot: string, bucket: TBucket): Promise<void> {
    await writeValidatedVaultJson(
      vaultRoot,
      this.buildMonthPath(bucket.month),
      this.config.schema,
      bucket,
    );
  }

  async listMonths(vaultRoot: string): Promise<string[]> {
    const dirPath = resolveSafeVaultPath(vaultRoot, this.config.directory);
    let entries: string[];
    try {
      entries = await readdir(dirPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') {
        return [];
      }
      throw error;
    }

    const months: string[] = [];
    for (const entry of entries) {
      const match = MONTH_FILE_REGEX.exec(entry);
      if (match?.[1]) {
        months.push(match[1]);
      }
    }
    return months.sort();
  }

  async purgeEntityKey(vaultRoot: string, entityId: string): Promise<void> {
    const months = await this.listMonths(vaultRoot);
    for (const month of months) {
      const bucket = await this.readBucket(vaultRoot, month);
      if (!bucket) continue;
      const records = this.config.getRecordsMap(bucket);
      if (!(entityId in records)) continue;
      const nextRecords = { ...records };
      delete nextRecords[entityId];
      await this.writeBucket(vaultRoot, this.config.setRecordsMap(bucket, nextRecords));
    }
  }
}
