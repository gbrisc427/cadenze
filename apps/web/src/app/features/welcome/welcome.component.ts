import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { VaultStoreService } from '../../core/services/vault-store.service';
import { AsciiBackdropComponent } from './ascii-backdrop.component';
import { AsciiWakeLogoComponent } from './ascii-wake-logo.component';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [AsciiBackdropComponent, AsciiWakeLogoComponent],
  host: { class: 'flex h-full min-w-0 flex-1 flex-col overflow-hidden' },
  template: `
    <div
      (pointermove)="onPointerMove($event)"
      (pointerdown)="onBackdropPointerDown($event)"
      (pointerleave)="backdropPointer.set(null)"
      class="relative flex h-full w-full items-center justify-center overflow-y-auto bg-[var(--bg-primary)] px-6 py-8"
    >
      <app-ascii-backdrop [pointer]="backdropPointer()" [ripple]="backdropRipple()" />

      <section class="relative z-10 w-full max-w-xl space-y-6">
        <div class="flex flex-col items-center gap-3 text-center">
          <app-ascii-wake-logo (ripple)="onLogoRipple()" />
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
          <div class="rounded-2xl border-[1.5px] border-[var(--accent-color)] bg-[var(--bg-card)] p-4 text-xs text-[var(--text-primary)] backdrop-blur-md">
            <p class="font-semibold">{{ i18n.t().welcome.missingVaultTitle }}</p>
            <p class="mt-1 truncate font-mono text-[var(--accent-color)]">{{ missingPath }}</p>
          </div>
        }

        @if (vaultStore.error(); as err) {
          <div class="rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] p-3.5 text-xs text-[var(--text-primary)] backdrop-blur-md">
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
                (keydown.enter)="onCreateVault()"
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
      </section>
    </div>
  `,
})
export class WelcomeComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly sound = inject(SoundEffectsService);
  readonly vaultStore = inject(VaultStoreService);
  readonly i18n = inject(I18nService);

  readonly username = signal('');
  readonly backdropPointer = signal<{ x: number; y: number } | null>(null);
  readonly backdropRipple = signal<{ x: number; y: number; seq: number } | null>(null);
  private rippleSeq = 0;

  async ngOnInit(): Promise<void> {
    await this.vaultStore.ensureInitialized();
  }

  onPointerMove(event: PointerEvent): void {
    this.backdropPointer.set({ x: event.clientX, y: event.clientY });
  }

  onBackdropPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, input, article, app-ascii-wake-logo')) {
      return;
    }
    this.rippleSeq += 1;
    this.backdropRipple.set({ x: event.clientX, y: event.clientY, seq: this.rippleSeq });
  }

  onLogoRipple(): void {
    this.sound.play('ui.select');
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
