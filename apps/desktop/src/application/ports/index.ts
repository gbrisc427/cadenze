import type {
  AppState,
  GoalDefinition,
  HabitDefinition,
  HabitMonthlyBucket,
  JournalMonthlyIndex,
  ReferenceableEntity,
  StateDefinition,
  StateMonthlyBucket,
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
  readRawDay(vaultRoot: string, date: string): Promise<string | null>;
  writeRawDay(vaultRoot: string, date: string, rawMarkdown: string): Promise<void>;
  deleteRawDay(vaultRoot: string, date: string): Promise<boolean>;
  listJournalDates(vaultRoot: string): Promise<string[]>;
  readMonthlyIndex(vaultRoot: string, month: string): Promise<JournalMonthlyIndex | null>;
  writeMonthlyIndex(vaultRoot: string, index: JournalMonthlyIndex): Promise<void>;
  listMonthlyIndexMonths(vaultRoot: string): Promise<string[]>;
  readReferenceableCatalogs(vaultRoot: string): Promise<ReferenceableEntity[]>;
}

export interface HabitRepositoryPort {
  readHabits(vaultRoot: string): Promise<HabitDefinition[]>;
  writeHabits(vaultRoot: string, habits: HabitDefinition[]): Promise<void>;
  readMonthlyBucket(vaultRoot: string, month: string): Promise<HabitMonthlyBucket | null>;
  writeMonthlyBucket(vaultRoot: string, bucket: HabitMonthlyBucket): Promise<void>;
  listBucketMonths(vaultRoot: string): Promise<string[]>;
  purgeHabitFromAllBuckets(vaultRoot: string, habitId: string): Promise<void>;
}

export interface StateRepositoryPort {
  readStates(vaultRoot: string): Promise<StateDefinition[]>;
  writeStates(vaultRoot: string, states: StateDefinition[]): Promise<void>;
  readMonthlyBucket(vaultRoot: string, month: string): Promise<StateMonthlyBucket | null>;
  writeMonthlyBucket(vaultRoot: string, bucket: StateMonthlyBucket): Promise<void>;
  listBucketMonths(vaultRoot: string): Promise<string[]>;
  purgeStateFromAllBuckets(vaultRoot: string, stateId: string): Promise<void>;
}

export interface GoalRepositoryPort {
  readGoals(vaultRoot: string): Promise<GoalDefinition[]>;
  writeGoals(vaultRoot: string, goals: GoalDefinition[]): Promise<void>;
}

export interface SaveFileDialogOptions {
  defaultPath: string;
  filters: Array<{ name: string; extensions: string[] }>;
}

export interface FileExportDialogPort {
  saveFileDialog(options: SaveFileDialogOptions): Promise<string | null>;
  writeExportFile(outputPath: string, data: string | Buffer): Promise<void>;
}

export interface TelemetryRepositoryPort {
  readJsonBucket<T>(vaultRoot: string, relativePath: string): Promise<T | null>;
  writeJsonBucket<T>(vaultRoot: string, relativePath: string, data: T): Promise<void>;
}
