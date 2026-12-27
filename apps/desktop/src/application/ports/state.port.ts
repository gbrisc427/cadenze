import type { StateDefinition, StateMonthlyBucket } from '@cadenze/shared';

export interface StateCatalogPort {
  readStates(vaultRoot: string): Promise<StateDefinition[]>;
  writeStates(vaultRoot: string, states: StateDefinition[]): Promise<void>;
}

export interface StateBucketPort {
  readMonthlyBucket(vaultRoot: string, month: string): Promise<StateMonthlyBucket | null>;
  writeMonthlyBucket(vaultRoot: string, bucket: StateMonthlyBucket): Promise<void>;
  listBucketMonths(vaultRoot: string): Promise<string[]>;
  purgeStateFromAllBuckets(vaultRoot: string, stateId: string): Promise<void>;
}

export interface StateRepositoryPort extends StateCatalogPort, StateBucketPort {}
