import { Injectable } from '@angular/core';
import type {
  VaultCreateRequest,
  VaultPathRequest,
  VaultSessionResult,
  VaultStatus,
} from '@cadenze/shared';
import { requireIpcNamespace } from './ipc-bridge.helper';
import type { VaultGateway } from './vault.gateway';

@Injectable()
export class DesktopIpcVaultGateway implements VaultGateway {
  private get vault() {
    return requireIpcNamespace('vault', 'Bóveda');
  }

  getStatus(): Promise<VaultStatus> {
    return this.vault.getStatus();
  }

  selectFolder(): Promise<string | null> {
    return this.vault.selectFolder();
  }

  create(payload: VaultCreateRequest): Promise<VaultSessionResult> {
    return this.vault.create(payload);
  }

  open(payload: VaultPathRequest): Promise<VaultSessionResult> {
    return this.vault.open(payload);
  }

  relocate(payload: VaultPathRequest): Promise<VaultSessionResult> {
    return this.vault.relocate(payload);
  }
}
