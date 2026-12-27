import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { AppPingResponse, Language } from '@cadenze/shared';
import { APP_GATEWAY } from '../../core/gateways/app.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { VaultStoreService } from '../../core/services/vault-store.service';

@Component({
  selector: 'app-welcome',
  standalone: true,
  host: { class: 'flex h-full min-w-0 flex-1 flex-col overflow-hidden' },
  template: `
    <div class="flex h-full w-full items-center justify-center overflow-y-auto bg-[var(--bg-primary)] px-6 py-8">
      <section class="w-full max-w-xl space-y-5">
        <div class="flex flex-col items-center gap-3 text-center">
          <img src="logo.svg" alt="CADENZE" class="h-14 w-14" />
          <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              CADENZE
            </h1>
            <span class="rounded-md bg-[var(--surface-aux)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)]">
              v0.1
            </span>
          </div>
        </div>

        @if (vaultStore.missingPreviousPath(); as missingPath) {
          <div class="rounded-2xl border-[1.5px] border-[var(--accent-color)] bg-[var(--bg-card)] p-4 text-xs text-[var(--text-primary)]">
            <p class="font-semibold">{{ i18n.t().welcome.missingVaultTitle }}</p>
            <p class="mt-1 truncate font-mono text-[var(--accent-color)]">{{ missingPath }}</p>
          </div>
        }

        @if (vaultStore.error(); as err) {
          <div class="rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] p-3.5 text-xs text-[var(--text-primary)]">
            {{ err }}
          </div>
        }

        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <article class="bento-card flex flex-col justify-between gap-4 p-5">
            <div class="space-y-3">
              <h2 class="text-sm font-bold text-[var(--text-primary)]">
                {{ i18n.t().welcome.createVaultBtn }}
              </h2>
              <input
                type="text"
                [value]="username()"
                (input)="username.set($any($event.target).value)"
                [placeholder]="i18n.t().welcome.usernamePlaceholder"
                class="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] outline-none"
              />
            </div>

            <button
              type="button"
              [disabled]="vaultStore.isLoading()"
              (click)="onCreateVault()"
              style="background-color: var(--accent-color); color: var(--bg-primary)"
              class="w-full cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold transition-transform duration-[160ms] active:scale-[0.98] disabled:opacity-50"
            >
              {{ i18n.t().welcome.createVaultBtn }}
            </button>
          </article>

          <article class="bento-card flex flex-col justify-between gap-4 p-5">
            <div class="space-y-2">
              <h2 class="text-sm font-bold text-[var(--text-primary)]">
                {{ i18n.t().welcome.openVaultBtn }}
              </h2>
              <p class="font-mono text-xs text-[var(--text-muted)]">.cadenze/</p>
            </div>

            <button
              type="button"
              [disabled]="vaultStore.isLoading()"
              (click)="onOpenVault()"
              class="glass-control w-full cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] transition-all duration-[160ms] hover:border-[var(--accent-color)] active:scale-[0.98] disabled:opacity-50"
            >
              {{ i18n.t().welcome.openVaultBtn }}
            </button>
          </article>
        </div>

        <footer class="bento-card flex items-center justify-between gap-3 px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
          <div class="flex items-center gap-2">
            @if (pingState(); as info) {
              <span
                class="h-2.5 w-2.5 rounded-full"
                [style.background-color]="info.platform === 'browser' ? 'rgba(238,227,225,0.3)' : 'var(--accent-color)'"
              ></span>
              <span>
                {{
                  info.platform === 'browser'
                    ? i18n.t().welcome.ipcFallback
                    : i18n.t().welcome.ipcConnected
                }}
              </span>
            } @else {
              <span class="h-2.5 w-2.5 rounded-full bg-[rgba(238,227,225,0.2)]"></span>
              <span>...</span>
            }
          </div>

          <div class="glass-well flex items-center gap-1 rounded-lg p-1">
            <button
              type="button"
              (click)="setLanguage('es')"
              [class.bg-[var(--bg-elevated)]]="i18n.language() === 'es'"
              [class.text-[var(--text-primary)]]="i18n.language() === 'es'"
              class="cursor-pointer rounded-md px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            >
              ES
            </button>
            <button
              type="button"
              (click)="setLanguage('en')"
              [class.bg-[var(--bg-elevated)]]="i18n.language() === 'en'"
              [class.text-[var(--text-primary)]]="i18n.language() === 'en'"
              class="cursor-pointer rounded-md px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
            >
              EN
            </button>
          </div>
        </footer>
      </section>
    </div>
  `,
})
export class WelcomeComponent implements OnInit {
  private readonly appGateway = inject(APP_GATEWAY);
  private readonly router = inject(Router);
  private readonly sound = inject(SoundEffectsService);
  readonly vaultStore = inject(VaultStoreService);
  readonly i18n = inject(I18nService);

  readonly pingState = signal<AppPingResponse | null>(null);
  readonly username = signal('');

  async ngOnInit(): Promise<void> {
    await this.vaultStore.ensureInitialized();
    const response = await this.appGateway.ping();
    this.pingState.set(response);
  }

  setLanguage(lang: Language): void {
    this.sound.play('ui.select');
    this.i18n.setLanguage(lang);
  }

  async onCreateVault(): Promise<void> {
    const selectedPath = await this.vaultStore.selectFolder();
    if (!selectedPath) {
      return;
    }

    await this.vaultStore.createVault(
      selectedPath,
      this.username().trim() || 'User',
      this.i18n.language(),
    );
    this.sound.play('vault.boot');
    await this.router.navigate(['/dashboard']);
  }

  async onOpenVault(): Promise<void> {
    const selectedPath = await this.vaultStore.selectFolder();
    if (!selectedPath) {
      return;
    }

    await this.vaultStore.openVault(selectedPath);
    this.sound.play('vault.boot');
    await this.router.navigate(['/dashboard']);
  }
}
