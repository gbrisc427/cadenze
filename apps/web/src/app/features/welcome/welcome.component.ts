import { Component, OnInit, inject, signal } from '@angular/core';
import type { AppPingResponse } from '@cadenze/shared';
import { APP_GATEWAY } from '../../core/gateways/app.gateway';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-welcome',
  standalone: true,
  template: `
    <section class="mx-auto flex max-w-2xl flex-col items-center gap-6 py-12 text-center">
      <img src="logo.svg" alt="CADENZE" class="h-20 w-20" />

      <div class="space-y-2">
        <h1 class="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          CADENZE
        </h1>
        <p class="text-sm text-[var(--text-muted)]">
          {{ i18n.t().welcome.subtitle }}
        </p>
      </div>

      <div
        class="w-full rounded-xl border border-[var(--surface-aux)] bg-[var(--bg-elevated)] p-5 text-left"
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

        @if (pingState(); as info) {
          <dl class="mt-4 grid grid-cols-2 gap-3 font-mono text-xs text-[var(--text-muted)]">
            <div>
              <dt class="opacity-70">platform</dt>
              <dd class="text-[var(--text-primary)]">{{ info.platform }}</dd>
            </div>
            <div>
              <dt class="opacity-70">electron / node</dt>
              <dd class="text-[var(--text-primary)]">
                {{ info.electronVersion }} / {{ info.nodeVersion }}
              </dd>
            </div>
          </dl>
        }
      </div>

      <p class="font-mono text-xs text-[var(--text-muted)]">
        {{ i18n.t().welcome.vaultHint }}
      </p>
    </section>
  `,
})
export class WelcomeComponent implements OnInit {
  private readonly appGateway = inject(APP_GATEWAY);
  readonly i18n = inject(I18nService);
  readonly pingState = signal<AppPingResponse | null>(null);

  async ngOnInit(): Promise<void> {
    const response = await this.appGateway.ping();
    this.pingState.set(response);
  }
}
