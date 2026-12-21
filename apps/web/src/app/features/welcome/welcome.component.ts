import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import type { AppPingResponse } from '@cadenze/shared';
import { APP_GATEWAY } from '../../core/gateways/app.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { VaultStoreService } from '../../core/services/vault-store.service';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="h-full overflow-y-auto px-6 py-8">
    <section class="mx-auto flex max-w-2xl flex-col items-center gap-6 py-10 text-center">
      <img src="logo.svg" alt="CADENZE" class="h-20 w-20" />

      <div class="space-y-2">
        <h1 class="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          CADENZE
        </h1>
        <p class="text-sm text-[var(--text-muted)]">
          {{ i18n.t().welcome.subtitle }}
        </p>
      </div>

      @if (vaultStore.missingPreviousPath(); as missingPath) {
        <div
          class="w-full rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-left text-xs text-amber-200"
        >
          <p class="font-semibold">{{ i18n.t().welcome.missingVaultTitle }}</p>
          <p class="mt-1 font-mono opacity-80">{{ missingPath }}</p>
          <p class="mt-1 opacity-90">{{ i18n.t().welcome.missingVaultHint }}</p>
        </div>
      }

      @if (vaultStore.error(); as err) {
        <div
          class="w-full rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-left text-xs text-red-200"
        >
          {{ err }}
        </div>
      }

      <div
        class="w-full space-y-4 rounded-xl border border-[var(--surface-aux)] bg-[var(--bg-elevated)] p-6 text-left"
      >
        <label class="block space-y-1.5">
          <span class="text-xs font-medium text-[var(--text-muted)]">
            {{ i18n.t().welcome.usernameLabel }}
          </span>
          <input
            type="text"
            [(ngModel)]="username"
            [placeholder]="i18n.t().welcome.usernamePlaceholder"
            class="w-full rounded-lg border border-[var(--surface-aux)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
          />
        </label>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            [disabled]="vaultStore.isLoading()"
            (click)="onCreateVault()"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {{ i18n.t().welcome.createVaultBtn }}
          </button>

          <button
            type="button"
            [disabled]="vaultStore.isLoading()"
            (click)="onOpenVault()"
            class="cursor-pointer rounded-lg border border-[var(--surface-aux)] bg-transparent px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-color)] disabled:opacity-50"
          >
            {{ i18n.t().welcome.openVaultBtn }}
          </button>
        </div>
      </div>

      <div
        class="w-full rounded-xl border border-[var(--surface-aux)]/60 bg-[var(--bg-elevated)] p-4 text-left"
      >
        <div class="flex items-center justify-between gap-4">
          <span class="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().welcome.ipcStatusLabel }}
          </span>
          @if (pingState(); as info) {
            <span
              class="rounded-full px-2.5 py-0.5 font-mono text-xs"
              style="background-color: color-mix(in srgb, var(--accent-color) 18%, transparent); color: var(--accent-color)"
            >
              {{
                info.platform === 'browser'
                  ? i18n.t().welcome.ipcFallback
                  : i18n.t().welcome.ipcConnected
              }}
            </span>
          } @else {
            <span class="font-mono text-xs text-[var(--text-muted)]">
              {{ i18n.t().welcome.checkingIpc }}
            </span>
          }
        </div>
      </div>

      <p class="font-mono text-xs text-[var(--text-muted)]">
        {{ i18n.t().welcome.vaultHint }}
      </p>
    </section>
    </div>
  `,
})
export class WelcomeComponent implements OnInit {
  private readonly appGateway = inject(APP_GATEWAY);
  private readonly router = inject(Router);
  readonly vaultStore = inject(VaultStoreService);
  readonly i18n = inject(I18nService);

  readonly pingState = signal<AppPingResponse | null>(null);
  username = 'Gabriel';

  async ngOnInit(): Promise<void> {
    await this.vaultStore.ensureInitialized();
    const response = await this.appGateway.ping();
    this.pingState.set(response);
  }

  async onCreateVault(): Promise<void> {
    const selectedPath = await this.vaultStore.selectFolder();
    if (!selectedPath) {
      return;
    }

    await this.vaultStore.createVault(
      selectedPath,
      this.username.trim() || 'Gabriel',
      this.i18n.language(),
    );
    await this.router.navigate(['/dashboard']);
  }

  async onOpenVault(): Promise<void> {
    const selectedPath = await this.vaultStore.selectFolder();
    if (!selectedPath) {
      return;
    }

    await this.vaultStore.openVault(selectedPath);
    await this.router.navigate(['/dashboard']);
  }
}
