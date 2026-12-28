import { z } from 'zod';
import {
  StateDefinitionSchema,
  StateMonthlyBucketSchema,
  type StateDefinition,
  type StateMonthlyBucket,
} from '@cadenze/shared';
import type { StateRepositoryPort } from '../../application/ports';
import { VAULT_PATHS } from '../../domain/shared/vaultLayout';
import { readValidatedVaultJson, writeValidatedVaultJson } from './jsonFileStore';
import { MonthlyBucketStore } from './monthlyBucketStore';

const StateCatalogSchema = z.array(StateDefinitionSchema);

export class StateFsAdapter implements StateRepositoryPort {
  private readonly buckets = new MonthlyBucketStore<StateMonthlyBucket>({
    directory: VAULT_PATHS.STATE_LOGS_DIR,
    schema: StateMonthlyBucketSchema,
    getRecordsMap: (bucket) => bucket.states,
    setRecordsMap: (bucket, nextMap) => ({
      month: bucket.month,
      states: nextMap as StateMonthlyBucket['states'],
    }),
  });

  async readStates(vaultRoot: string): Promise<StateDefinition[]> {
    return readValidatedVaultJson(vaultRoot, VAULT_PATHS.STATES, StateCatalogSchema, []);
  }

  async writeStates(vaultRoot: string, states: StateDefinition[]): Promise<void> {
    await writeValidatedVaultJson(vaultRoot, VAULT_PATHS.STATES, StateCatalogSchema, states);
  }

  async readMonthlyBucket(vaultRoot: string, month: string): Promise<StateMonthlyBucket | null> {
    return this.buckets.readBucket(vaultRoot, month);
  }

  async writeMonthlyBucket(vaultRoot: string, bucket: StateMonthlyBucket): Promise<void> {
    await this.buckets.writeBucket(vaultRoot, bucket);
  }

  async listBucketMonths(vaultRoot: string): Promise<string[]> {
    return this.buckets.listMonths(vaultRoot);
  }

  async purgeStateFromAllBuckets(vaultRoot: string, stateId: string): Promise<void> {
    await this.buckets.purgeEntityKey(vaultRoot, stateId);
  }
}
