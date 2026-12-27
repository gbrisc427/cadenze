import { IPC_CHANNELS, UserConfigUpdateSchema } from '@cadenze/shared';
import { getAppHealth } from '../../application/use-cases/getAppHealth';
import { getUserConfig } from '../../application/use-cases/user/getUserConfig';
import { updateUserConfig } from '../../application/use-cases/user/updateUserConfig';
import { createDesktopPorts, type DesktopPorts } from '../../compositionRoot';
import { registerAnalyticsIpcHandlers } from './analyticsIpc';
import { registerGoalIpcHandlers } from './goalIpc';
import { registerHabitIpcHandlers } from './habitIpc';
import { registerIpcQuery, registerValidatedIpcHandler, resetAllIpcHandlers } from './ipcHelper';
import { registerJournalIpcHandlers } from './journalIpc';
import { registerStateIpcHandlers } from './stateIpc';
import { registerVaultIpcHandlers } from './vaultIpc';

/**
 * Registra todos los handlers IPC por dominio sobre el contenedor de puertos inyectado.
 */
export function registerIpcHandlers(ports: DesktopPorts = createDesktopPorts()): void {
  resetAllIpcHandlers();

  registerIpcQuery(IPC_CHANNELS.APP_PING, () =>
    getAppHealth({
      appVersion: '0.1.0-beta.0',
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node,
      platform: process.platform,
    }),
  );

  registerVaultIpcHandlers(ports);

  registerIpcQuery(IPC_CHANNELS.CONFIG_GET, () =>
    getUserConfig(ports.appStatePort, ports.configPort, ports.clock.now()),
  );
  registerValidatedIpcHandler(IPC_CHANNELS.CONFIG_UPDATE, UserConfigUpdateSchema, (payload) =>
    updateUserConfig(payload, ports.appStatePort, ports.configPort, ports.clock.now()),
  );

  registerJournalIpcHandlers(ports);
  registerHabitIpcHandlers(ports);
  registerStateIpcHandlers(ports);
  registerGoalIpcHandlers(ports);
  registerAnalyticsIpcHandlers(ports);
}
