import type { VaultStatus } from '@cadenze/shared';
import type { AppStatePort, VaultPort } from '../../ports';

/**
 * Consulta si existe una boveda activa configurada y valida que su carpeta siga existiendo en disco.
 */
export async function getVaultStatus(
  appStatePort: AppStatePort,
  vaultPort: VaultPort,
): Promise<VaultStatus> {
  const appState = await appStatePort.readState();
  if (!appState.activeVaultPath) {
    return {
      hasVault: false,
      vaultPath: null,
      isValid: false,
    };
  }

  const exists = await vaultPort.directoryExists(appState.activeVaultPath);
  if (!exists) {
    return {
      hasVault: false,
      vaultPath: null,
      isValid: false,
      missingPreviousPath: appState.activeVaultPath,
    };
  }

  return {
    hasVault: true,
    vaultPath: appState.activeVaultPath,
    isValid: true,
  };
}
