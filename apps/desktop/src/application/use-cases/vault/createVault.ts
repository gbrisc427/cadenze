import {
  VaultCreateRequestSchema,
  createDefaultUserConfig,
  type UserConfig,
  type VaultCreateRequest,
  type VaultSessionResult,
} from '@cadenze/shared';
import type {
  AppStatePort,
  ConfigPort,
  GoalRepositoryPort,
  GoalStatusSyncPort,
  HabitCatalogPort,
  IdGeneratorPort,
  JournalStoragePort,
  StateCatalogPort,
  VaultPort,
} from '../../ports';
import { seedOnboarding } from './seedOnboarding';

export interface VaultSessionDeps {
  appStatePort: AppStatePort;
  vaultPort: VaultPort;
  configPort: ConfigPort;
  journalStorage: JournalStoragePort;
  habitCatalog: HabitCatalogPort;
  stateCatalog: StateCatalogPort;
  goalRepo: GoalRepositoryPort;
  idGenerator: IdGeneratorPort;
  goalStatusSync?: GoalStatusSyncPort;
}

/**
 * Inicializa o abre una bóveda asegurando su estructura, ejecutando el Onboarding
 * de forma idempotente solo si `onboardingCompleted` es false, y sincronizando
 * los estados automáticos de metas al abrir.
 */
export async function initializeVaultSession(
  input: {
    vaultPath: string;
    username?: string;
    language?: 'es' | 'en';
  },
  deps: VaultSessionDeps,
  now: Date = new Date(),
): Promise<VaultSessionResult> {
  await deps.vaultPort.ensureVaultStructure(input.vaultPath);

  const existingConfig = await deps.configPort.readConfig(input.vaultPath);
  let config: UserConfig =
    existingConfig ??
    createDefaultUserConfig(
      {
        username: input.username,
        language: input.language,
        onboardingCompleted: false,
      },
      now,
    );

  if (!config.onboardingCompleted) {
    await seedOnboarding(
      input.vaultPath,
      config,
      {
        journalStorage: deps.journalStorage,
        habitCatalog: deps.habitCatalog,
        stateCatalog: deps.stateCatalog,
        goalRepo: deps.goalRepo,
        idGenerator: deps.idGenerator,
      },
      now,
    );
    config = {
      ...config,
      onboardingCompleted: true,
      updatedAt: now.toISOString(),
    };
    await deps.configPort.writeConfig(input.vaultPath, config);
  } else if (deps.goalStatusSync) {
    await deps.goalStatusSync.syncForVault(input.vaultPath);
  }

  await deps.appStatePort.writeState({ activeVaultPath: input.vaultPath });

  return {
    status: {
      hasVault: true,
      vaultPath: input.vaultPath,
      isValid: true,
    },
    config,
  };
}

/**
 * Crea una bóveda CADENZE en la carpeta seleccionada y siembra el Onboarding inicial.
 */
export async function createVault(
  rawRequest: VaultCreateRequest,
  deps: VaultSessionDeps,
  now: Date = new Date(),
): Promise<VaultSessionResult> {
  const request = VaultCreateRequestSchema.parse(rawRequest);
  return initializeVaultSession(request, deps, now);
}
