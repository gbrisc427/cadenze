import {
  VaultPathRequestSchema,
  type VaultPathRequest,
  type VaultSessionResult,
} from '@cadenze/shared';
import { initializeVaultSession, type VaultSessionDeps } from './createVault';

/**
 * Reubica la bóveda activa a una nueva carpeta, actualiza app-state.json y devuelve la configuración cargada.
 */
export async function relocateVault(
  rawRequest: VaultPathRequest,
  deps: VaultSessionDeps,
  now: Date = new Date(),
): Promise<VaultSessionResult> {
  const { vaultPath } = VaultPathRequestSchema.parse(rawRequest);
  return initializeVaultSession({ vaultPath }, deps, now);
}
