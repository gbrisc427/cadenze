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
  OnboardingSeedPort,
  VaultPort,
} from '../../ports';

/**
 * Inicializa o abre una boveda asegurando su estructura y ejecutando el Onboarding
 * de forma idempotente solo si `onboardingCompleted` es false.
 */
export async function initializeVaultSession(
  input: {
    vaultPath: string;
    username?: string;
    language?: 'es' | 'en';
  },
  deps: {
    appStatePort: AppStatePort;
    vaultPort: VaultPort;
    configPort: ConfigPort;
    onboardingSeedPort: OnboardingSeedPort;
  },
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
    await deps.onboardingSeedPort.seedInitialData(input.vaultPath, config, now);
    config = {
      ...config,
      onboardingCompleted: true,
      updatedAt: now.toISOString(),
    };
    await deps.configPort.writeConfig(input.vaultPath, config);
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
 * Crea una boveda CADENZE en la carpeta seleccionada y siembra el Onboarding inicial.
 */
export async function createVault(
  rawRequest: VaultCreateRequest,
  deps: {
    appStatePort: AppStatePort;
    vaultPort: VaultPort;
    configPort: ConfigPort;
    onboardingSeedPort: OnboardingSeedPort;
  },
  now: Date = new Date(),
): Promise<VaultSessionResult> {
  const request = VaultCreateRequestSchema.parse(rawRequest);
  return initializeVaultSession(request, deps, now);
}
