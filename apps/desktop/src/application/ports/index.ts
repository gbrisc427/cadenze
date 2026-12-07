import type {
  AppState,
  JournalDayPayload,
  UserConfig,
} from '@cadenze/shared';

export interface AppStatePort {
  readState(): Promise<AppState>;
  writeState(state: AppState): Promise<void>;
}

export interface VaultPort {
  selectVaultDirectory(): Promise<string | null>;
  directoryExists(dirPath: string): Promise<boolean>;
  ensureVaultStructure(vaultRoot: string): Promise<void>;
  hasConfigFile(vaultRoot: string): Promise<boolean>;
}

export interface ConfigPort {
  readConfig(vaultRoot: string): Promise<UserConfig | null>;
  writeConfig(vaultRoot: string, config: UserConfig): Promise<void>;
}

export interface OnboardingSeedPort {
  seedInitialData(vaultRoot: string, config: UserConfig, now?: Date): Promise<void>;
}

export interface JournalStoragePort {
  readDay(vaultRoot: string, date: string): Promise<JournalDayPayload | null>;
  writeDay(vaultRoot: string, payload: JournalDayPayload): Promise<void>;
}

export interface TelemetryRepositoryPort {
  readJsonBucket<T>(vaultRoot: string, relativePath: string): Promise<T | null>;
  writeJsonBucket<T>(vaultRoot: string, relativePath: string, data: T): Promise<void>;
}
