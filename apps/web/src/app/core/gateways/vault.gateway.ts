import { InjectionToken } from '@angular/core';
import type {
  VaultCreateRequest,
  VaultPathRequest,
  VaultSessionResult,
  VaultStatus,
} from '@cadenze/shared';

export interface VaultGateway {
  getStatus(): Promise<VaultStatus>;
  selectFolder(): Promise<string | null>;
  create(payload: VaultCreateRequest): Promise<VaultSessionResult>;
  open(payload: VaultPathRequest): Promise<VaultSessionResult>;
  relocate(payload: VaultPathRequest): Promise<VaultSessionResult>;
}

export const VAULT_GATEWAY = new InjectionToken<VaultGateway>('VAULT_GATEWAY');
