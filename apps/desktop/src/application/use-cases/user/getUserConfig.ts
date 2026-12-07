import { createDefaultUserConfig, type UserConfig } from '@cadenze/shared';
import type { AppStatePort, ConfigPort } from '../../ports';

/**
 * Lee la configuracion de perfil y preferencias de la boveda activa.
 */
export async function getUserConfig(
  appStatePort: AppStatePort,
  configPort: ConfigPort,
): Promise<UserConfig> {
  const appState = await appStatePort.readState();
  if (!appState.activeVaultPath) {
    throw new Error('NO_ACTIVE_VAULT');
  }

  const existing = await configPort.readConfig(appState.activeVaultPath);
  if (existing) {
    return existing;
  }

  const fallback = createDefaultUserConfig({ onboardingCompleted: true });
  await configPort.writeConfig(appState.activeVaultPath, fallback);
  return fallback;
}
