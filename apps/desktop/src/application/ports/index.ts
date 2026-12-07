import type { JournalDayPayload, UserConfig } from '@cadenze/shared';

export interface VaultPort {
  selectVaultDirectory(): Promise<string | null>;
  getActiveVaultPath(): Promise<string | null>;
  ensureVaultStructure(vaultRoot: string): Promise<void>;
}

export interface ConfigPort {
  readConfig(vaultRoot: string): Promise<UserConfig>;
  writeConfig(vaultRoot: string, config: UserConfig): Promise<void>;
}

export interface JournalStoragePort {
  readDay(vaultRoot: string, date: string): Promise<JournalDayPayload | null>;
  writeDay(vaultRoot: string, payload: JournalDayPayload): Promise<void>;
}

export interface TelemetryRepositoryPort {
  readJsonBucket<T>(vaultRoot: string, relativePath: string): Promise<T | null>;
  writeJsonBucket<T>(vaultRoot: string, relativePath: string, data: T): Promise<void>;
}
