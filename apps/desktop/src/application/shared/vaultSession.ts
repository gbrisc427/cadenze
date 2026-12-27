import type { AppStatePort } from '../ports';

/**
 * Obtiene la ruta absoluta de la bóveda activa o lanza `NO_ACTIVE_VAULT`.
 */
export async function requireActiveVaultPath(appStatePort: AppStatePort): Promise<string> {
  const state = await appStatePort.readState();
  if (!state.activeVaultPath) {
    throw new Error('NO_ACTIVE_VAULT');
  }
  return state.activeVaultPath;
}
