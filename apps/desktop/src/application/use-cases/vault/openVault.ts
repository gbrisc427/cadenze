import {
  VaultPathRequestSchema,
  type VaultPathRequest,
  type VaultSessionResult,
} from '@cadenze/shared';
import type {
  AppStatePort,
  ConfigPort,
  OnboardingSeedPort,
  VaultPort,
} from '../../ports';
import { initializeVaultSession } from './createVault';

/**
 * Abre una boveda existente verificando que la carpeta exista en disco.
 */
export async function openVault(
  rawRequest: VaultPathRequest,
  deps: {
    appStatePort: AppStatePort;
    vaultPort: VaultPort;
    configPort: ConfigPort;
    onboardingSeedPort: OnboardingSeedPort;
  },
  now: Date = new Date(),
): Promise<VaultSessionResult> {
  const { vaultPath } = VaultPathRequestSchema.parse(rawRequest);
  const exists = await deps.vaultPort.directoryExists(vaultPath);
  if (!exists) {
    throw new Error(`VAULT_DIRECTORY_NOT_FOUND: ${vaultPath}`);
  }

  return initializeVaultSession({ vaultPath }, deps, now);
}
