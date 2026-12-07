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
 * Reubica la boveda activa a una nueva carpeta, actualiza app-state.json y devuelve la configuracion cargada.
 */
export async function relocateVault(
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
  return initializeVaultSession({ vaultPath }, deps, now);
}
