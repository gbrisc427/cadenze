import {
  UserConfigSchema,
  UserConfigUpdateSchema,
  createDefaultUserConfig,
  type UserConfig,
  type UserConfigUpdate,
} from '@cadenze/shared';
import type { AppStatePort, ConfigPort } from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';

/**
 * Actualiza parcialmente la configuración de la bóveda activa con validación Zod.
 */
export async function updateUserConfig(
  rawPatch: UserConfigUpdate,
  appStatePort: AppStatePort,
  configPort: ConfigPort,
  now: Date = new Date(),
): Promise<UserConfig> {
  const patch = UserConfigUpdateSchema.parse(rawPatch);
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const current =
    (await configPort.readConfig(vaultRoot)) ??
    createDefaultUserConfig({ onboardingCompleted: true }, now);

  const merged = UserConfigSchema.parse({
    ...current,
    ...patch,
    updatedAt: now.toISOString(),
  });

  await configPort.writeConfig(vaultRoot, merged);
  return merged;
}
