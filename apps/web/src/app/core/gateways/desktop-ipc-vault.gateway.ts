import { Injectable } from '@angular/core';
import {
  createDefaultUserConfig,
  type VaultCreateRequest,
  type VaultPathRequest,
  type VaultSessionResult,
  type VaultStatus,
} from '@cadenze/shared';
import type { VaultGateway } from './vault.gateway';

@Injectable()
export class DesktopIpcVaultGateway implements VaultGateway {
  private browserFallbackPath: string | null = null;

  async getStatus(): Promise<VaultStatus> {
    if (window.cadenzeApi?.vault) {
      return window.cadenzeApi.vault.getStatus();
    }

    return {
      hasVault: this.browserFallbackPath !== null,
      vaultPath: this.browserFallbackPath,
      isValid: this.browserFallbackPath !== null,
    };
  }

  async selectFolder(): Promise<string | null> {
    if (window.cadenzeApi?.vault) {
      return window.cadenzeApi.vault.selectFolder();
    }
    return '/browser-preview/cadenze-vault';
  }

  async create(payload: VaultCreateRequest): Promise<VaultSessionResult> {
    if (window.cadenzeApi?.vault) {
      return window.cadenzeApi.vault.create(payload);
    }

    this.browserFallbackPath = payload.vaultPath;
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
    if (window.cadenzeApi?.vault) {
      return window.cadenzeApi.vault.open(payload);
    }

    this.browserFallbackPath = payload.vaultPath;
    return {
      status: { hasVault: true, vaultPath: payload.vaultPath, isValid: true },
      config: createDefaultUserConfig({ onboardingCompleted: true }),
    };
  }

  async relocate(payload: VaultPathRequest): Promise<VaultSessionResult> {
    if (window.cadenzeApi?.vault) {
      return window.cadenzeApi.vault.relocate(payload);
    }

    this.browserFallbackPath = payload.vaultPath;
    return {
      status: { hasVault: true, vaultPath: payload.vaultPath, isValid: true },
      config: createDefaultUserConfig({ onboardingCompleted: true }),
    };
  }
}
