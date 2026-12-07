import { Injectable, computed, inject, signal } from '@angular/core';
import type { Language, VaultStatus } from '@cadenze/shared';
import { VAULT_GATEWAY } from '../gateways/vault.gateway';
import { UserConfigStoreService } from './user-config-store.service';

@Injectable({ providedIn: 'root' })
export class VaultStoreService {
  private readonly gateway = inject(VAULT_GATEWAY);
  private readonly userConfigStore = inject(UserConfigStoreService);

  private readonly statusSignal = signal<VaultStatus>({
    hasVault: false,
    vaultPath: null,
    isValid: false,
  });
  private readonly initializedSignal = signal(false);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly status = this.statusSignal.asReadonly();
  readonly isInitialized = this.initializedSignal.asReadonly();
  readonly isLoading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly hasVault = computed(() => this.statusSignal().hasVault && this.statusSignal().isValid);
  readonly vaultPath = computed(() => this.statusSignal().vaultPath);
  readonly missingPreviousPath = computed(() => this.statusSignal().missingPreviousPath ?? null);

  async ensureInitialized(): Promise<boolean> {
    if (this.initializedSignal()) {
      return this.hasVault();
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const status = await this.gateway.getStatus();
      this.statusSignal.set(status);
      if (status.hasVault && status.isValid) {
        await this.userConfigStore.load();
      }
      this.initializedSignal.set(true);
      return status.hasVault && status.isValid;
    } catch (err) {
      this.errorSignal.set(err instanceof Error ? err.message : 'Vault status error');
      this.initializedSignal.set(true);
      return false;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async selectFolder(): Promise<string | null> {
    return this.gateway.selectFolder();
  }

  async createVault(vaultPath: string, username?: string, language?: Language): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const result = await this.gateway.create({ vaultPath, username, language });
      this.statusSignal.set(result.status);
      this.userConfigStore.applyConfig(result.config);
      this.initializedSignal.set(true);
    } catch (err) {
      this.errorSignal.set(err instanceof Error ? err.message : 'Vault creation failed');
      throw err;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async openVault(vaultPath: string): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const result = await this.gateway.open({ vaultPath });
      this.statusSignal.set(result.status);
      this.userConfigStore.applyConfig(result.config);
      this.initializedSignal.set(true);
    } catch (err) {
      this.errorSignal.set(err instanceof Error ? err.message : 'Vault open failed');
      throw err;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async relocateVault(vaultPath: string): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const result = await this.gateway.relocate({ vaultPath });
      this.statusSignal.set(result.status);
      this.userConfigStore.applyConfig(result.config);
      this.initializedSignal.set(true);
    } catch (err) {
      this.errorSignal.set(err instanceof Error ? err.message : 'Vault relocation failed');
      throw err;
    } finally {
      this.loadingSignal.set(false);
    }
  }
}
