import {
  VaultPathRequestSchema,
  type VaultPathRequest,
  type VaultSessionResult,
} from '@cadenze/shared';
import { initializeVaultSession, type VaultSessionDeps } from './createVault';

/**
 * Abre una bóveda existente verificando que la carpeta exista en disco.
 */
export async function openVault(
  rawRequest: VaultPathRequest,
  deps: VaultSessionDeps,
  now: Date = new Date(),
): Promise<VaultSessionResult> {
  const { vaultPath } = VaultPathRequestSchema.parse(rawRequest);
  const exists = await deps.vaultPort.directoryExists(vaultPath);
  if (!exists) {
    throw new Error(`VAULT_DIRECTORY_NOT_FOUND: ${vaultPath}`);
  }

  return initializeVaultSession({ vaultPath }, deps, now);
}
