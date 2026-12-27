import path from 'node:path';
import {
  IPC_CHANNELS,
  VaultCreateRequestSchema,
  VaultPathRequestSchema,
} from '@cadenze/shared';
import { createVault, type VaultSessionDeps } from '../../application/use-cases/vault/createVault';
import { getVaultStatus } from '../../application/use-cases/vault/getVaultStatus';
import { openVault } from '../../application/use-cases/vault/openVault';
import { relocateVault } from '../../application/use-cases/vault/relocateVault';
import { selectVaultDirectory } from '../../application/use-cases/vault/selectVaultDirectory';
import type { DesktopPorts } from '../../compositionRoot';
import { registerIpcQuery, registerValidatedIpcHandler } from './ipcHelper';

function assertAbsoluteVaultPath(vaultPath: string): void {
  if (!vaultPath || vaultPath.includes('\0') || !path.isAbsolute(vaultPath)) {
    throw new Error(`INVALID_VAULT_PATH: ${vaultPath}`);
  }
}

export function registerVaultIpcHandlers(ports: DesktopPorts): void {
  const sessionDeps: VaultSessionDeps = {
    appStatePort: ports.appStatePort,
    vaultPort: ports.vaultPort,
    configPort: ports.configPort,
    journalStorage: ports.journalStorage,
    habitCatalog: ports.habitRepo,
    stateCatalog: ports.stateRepo,
    goalRepo: ports.goalRepo,
    idGenerator: ports.idGenerator,
    goalStatusSync: ports.goalStatusSync,
  };

  registerIpcQuery(IPC_CHANNELS.VAULT_STATUS, () =>
    getVaultStatus(ports.appStatePort, ports.vaultPort),
  );

  registerIpcQuery(IPC_CHANNELS.VAULT_SELECT, () => selectVaultDirectory(ports.dialogPort));

  registerValidatedIpcHandler(IPC_CHANNELS.VAULT_CREATE, VaultCreateRequestSchema, (payload) => {
    assertAbsoluteVaultPath(payload.vaultPath);
    return createVault(payload, sessionDeps, ports.clock.now());
  });

  registerValidatedIpcHandler(IPC_CHANNELS.VAULT_OPEN, VaultPathRequestSchema, (payload) => {
    assertAbsoluteVaultPath(payload.vaultPath);
    return openVault(payload, sessionDeps, ports.clock.now());
  });

  registerValidatedIpcHandler(IPC_CHANNELS.VAULT_RELOCATE, VaultPathRequestSchema, (payload) => {
    assertAbsoluteVaultPath(payload.vaultPath);
    return relocateVault(payload, sessionDeps, ports.clock.now());
  });
}
