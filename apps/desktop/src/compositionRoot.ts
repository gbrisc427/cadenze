import { app } from 'electron';
import type {
  AppStatePort,
  ClockPort,
  ConfigPort,
  FileExportPort,
  GoalRepositoryPort,
  GoalStatusSyncPort,
  HabitRepositoryPort,
  IdGeneratorPort,
  JournalStoragePort,
  NativeDialogPort,
  StateRepositoryPort,
  VaultPort,
  ZipArchiverPort,
} from './application/ports';
import { createGoalStatusSyncer } from './application/use-cases/goal/syncGoalStatuses';
import { CryptoIdGeneratorAdapter } from './infrastructure/adapters/cryptoIdGeneratorAdapter';
import { ElectronDialogAdapter } from './infrastructure/adapters/electronDialogAdapter';
import { JsZipArchiverAdapter } from './infrastructure/adapters/jsZipArchiverAdapter';
import { SystemClockAdapter } from './infrastructure/adapters/systemClockAdapter';
import { AppStateFsAdapter } from './infrastructure/fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from './infrastructure/fs-adapters/configFsAdapter';
import { FileExportFsAdapter } from './infrastructure/fs-adapters/fileExportFsAdapter';
import { GoalFsAdapter } from './infrastructure/fs-adapters/goalFsAdapter';
import { HabitFsAdapter } from './infrastructure/fs-adapters/habitFsAdapter';
import { JournalFsAdapter } from './infrastructure/fs-adapters/journalFsAdapter';
import { StateFsAdapter } from './infrastructure/fs-adapters/stateFsAdapter';
import { VaultFsAdapter } from './infrastructure/fs-adapters/vaultFsAdapter';

export interface DesktopPorts {
  appStatePort: AppStatePort;
  vaultPort: VaultPort;
  configPort: ConfigPort;
  journalStorage: JournalStoragePort;
  habitRepo: HabitRepositoryPort;
  stateRepo: StateRepositoryPort;
  goalRepo: GoalRepositoryPort;
  dialogPort: NativeDialogPort;
  fileExportPort: FileExportPort;
  zipArchiver: ZipArchiverPort;
  clock: ClockPort;
  idGenerator: IdGeneratorPort;
  goalStatusSync: GoalStatusSyncPort;
}

/**
 * Composition Root único de Desktop: instancia todos los adaptadores concretos
 * y devuelve únicamente interfaces de puertos para los driving adapters (IPC).
 */
export function createDesktopPorts(userDataPath: string = app.getPath('userData')): DesktopPorts {
  const appStatePort = new AppStateFsAdapter(userDataPath);
  const vaultPort = new VaultFsAdapter();
  const configPort = new ConfigFsAdapter();
  const journalStorage = new JournalFsAdapter();
  const habitRepo = new HabitFsAdapter();
  const stateRepo = new StateFsAdapter();
  const goalRepo = new GoalFsAdapter();
  const dialogPort = new ElectronDialogAdapter();
  const fileExportPort = new FileExportFsAdapter();
  const zipArchiver = new JsZipArchiverAdapter();
  const clock = new SystemClockAdapter();
  const idGenerator = new CryptoIdGeneratorAdapter();
  const goalStatusSync = createGoalStatusSyncer(goalRepo, habitRepo, stateRepo, clock);

  return {
    appStatePort,
    vaultPort,
    configPort,
    journalStorage,
    habitRepo,
    stateRepo,
    goalRepo,
    dialogPort,
    fileExportPort,
    zipArchiver,
    clock,
    idGenerator,
    goalStatusSync,
  };
}
