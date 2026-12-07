import {
  UserConfigSchema,
  UserConfigUpdateSchema,
  type UserConfig,
  type UserConfigUpdate,
} from '@cadenze/shared';
import type { AppStatePort, ConfigPort } from '../../ports';
import { getUserConfig } from './getUserConfig';

/**
 * Valida y aplica cambios parciales de perfil/preferencias en .cadenze/config.json.
 */
export async function updateUserConfig(
  rawPatch: UserConfigUpdate,
  appStatePort: AppStatePort,
  configPort: ConfigPort,
  now: Date = new Date(),
): Promise<UserConfig> {
  const patch = UserConfigUpdateSchema.parse(rawPatch);
  const appState = await appStatePort.readState();
  if (!appState.activeVaultPath) {
    throw new Error('NO_ACTIVE_VAULT');
  }

  const current = await getUserConfig(appStatePort, configPort);
  const nextConfig = UserConfigSchema.parse({
    ...current,
    ...patch,
    updatedAt: now.toISOString(),
  });

  await configPort.writeConfig(appState.activeVaultPath, nextConfig);
  return nextConfig;
}
