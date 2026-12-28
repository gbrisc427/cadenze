import { Injectable } from '@angular/core';
import {
  createDefaultUserConfig,
  type VaultCreateRequest,
  type VaultPathRequest,
  type VaultSessionResult,
  type VaultStatus,
} from '@cadenze/shared';
import type { VaultGateway } from '../vault.gateway';

@Injectable()
export class BrowserMockVaultGateway implements VaultGateway {
  private activePath: string | null = null;

  async getStatus(): Promise<VaultStatus> {
    return {
      hasVault: this.activePath !== null,
      vaultPath: this.activePath,
      isValid: this.activePath !== null,
    };
  }

  async selectFolder(): Promise<string | null> {
    return '/browser-preview/cadenze-vault';
  }

  async create(payload: VaultCreateRequest): Promise<VaultSessionResult> {
    this.activePath = payload.vaultPath;
    return {
      status: { hasVault: true, vaultPath: payload.vaultPath, isValid: true },
      config: createDefaultUserConfig({
        username: payload.username,
        language: payload.language,
        onboardingCompleted: true,
      }),
    };
  }

  async open(payload: VaultPathRequest): Promise<VaultSessionResult> {
    this.activePath = payload.vaultPath;
    return {
      status: { hasVault: true, vaultPath: payload.vaultPath, isValid: true },
      config: createDefaultUserConfig({ onboardingCompleted: true }),
    };
  }

  async relocate(payload: VaultPathRequest): Promise<VaultSessionResult> {
    this.activePath = payload.vaultPath;
    return {
      status: { hasVault: true, vaultPath: payload.vaultPath, isValid: true },
      config: createDefaultUserConfig({ onboardingCompleted: true }),
    };
  }
}
