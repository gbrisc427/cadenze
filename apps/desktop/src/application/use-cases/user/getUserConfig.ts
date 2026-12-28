import { createDefaultUserConfig, type UserConfig } from '@cadenze/shared';
import type { AppStatePort, ConfigPort } from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';

/**
 * Lee la configuración de perfil y preferencias de la bóveda activa (lectura pura, CQS).
 */
export async function getUserConfig(
  appStatePort: AppStatePort,
  configPort: ConfigPort,
  now: Date = new Date(),
): Promise<UserConfig> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const existing = await configPort.readConfig(vaultRoot);
  if (existing) {
    return existing;
  }

  return createDefaultUserConfig({ onboardingCompleted: true }, now);
}
