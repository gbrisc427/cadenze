import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  PRESET_ACCENT_COLORS,
  PRESET_SECTION_SEPARATORS,
  type Language,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { VaultStoreService } from '../../core/services/vault-store.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="h-full overflow-y-auto px-6 py-8">
    <section class="mx-auto max-w-3xl space-y-6 pb-10">
      <header class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-2xl font-semibold text-[var(--text-primary)]">
            {{ i18n.t().settings.title }}
          </h2>
          <p class="mt-1 text-sm text-[var(--text-muted)]">
            {{ i18n.t().settings.subtitle }}
          </p>
        </div>

        @if (userConfigStore.saving()) {
          <span class="font-mono text-xs text-[var(--accent-color)]">
            {{ i18n.t().settings.saving }}
          </span>
        } @else if (savedNotice()) {
          <span class="font-mono text-xs text-[var(--accent-color)]">
            {{ i18n.t().settings.saved }}
          </span>
        }
      </header>

      <!-- Perfil de usuario (RF-USER-01, RF-USER-02) -->
      <div class="rounded-xl border border-[var(--surface-aux)] bg-[var(--bg-elevated)] p-5">
        <h3 class="text-sm font-semibold text-[var(--text-primary)]">
          {{ i18n.t().settings.profileTitle }}
        </h3>
        <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label class="flex-1 space-y-1.5">
            <span class="text-xs text-[var(--text-muted)]">
              {{ i18n.t().settings.usernameLabel }}
            </span>
            <input
              type="text"
              [(ngModel)]="usernameDraft"
              data-testid="settings-username-input"
              class="w-full rounded-lg border border-[var(--surface-aux)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>
          <button
            type="button"
            (click)="saveUsername()"
            data-testid="settings-save-username"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold hover:opacity-90"
          >
            {{ i18n.t().settings.saveProfileBtn }}
          </button>
        </div>
      </div>

      <!-- Apariencia e Idioma (RF-USER-03, RF-USER-04) -->
      <div class="rounded-xl border border-[var(--surface-aux)] bg-[var(--bg-elevated)] p-5 space-y-5">
        <h3 class="text-sm font-semibold text-[var(--text-primary)]">
          {{ i18n.t().settings.appearanceTitle }}
        </h3>

        <div class="space-y-2">
          <span class="text-xs text-[var(--text-muted)]">
            {{ i18n.t().settings.accentColorLabel }}
          </span>
          <div class="flex flex-wrap items-center gap-2.5">
            @for (color of accentPresets; track color) {
              <button
                type="button"
                (click)="selectAccentColor(color)"
                [attr.aria-label]="color"
                [style.background-color]="color"
                [class.ring-2]="accentColorDraft === color"
                class="h-7 w-7 cursor-pointer rounded-full ring-white/80 ring-offset-2 ring-offset-[var(--bg-elevated)] transition-transform hover:scale-105"
              ></button>
            }

            <input
              type="color"
              [(ngModel)]="accentColorDraft"
              (change)="selectAccentColor(accentColorDraft)"
              class="h-8 w-10 cursor-pointer rounded border border-[var(--surface-aux)] bg-transparent"
            />
            <span class="font-mono text-xs text-[var(--text-muted)]">{{ accentColorDraft }}</span>
          </div>
        </div>

        <div class="space-y-2">
          <span class="text-xs text-[var(--text-muted)]">
            {{ i18n.t().settings.languageLabel }}
          </span>
          <div class="flex gap-2">
            <button
              type="button"
              data-testid="settings-lang-es"
              (click)="selectLanguage('es')"
              [class.border-[var(--accent-color)]]="i18n.language() === 'es'"
              [class.text-[var(--accent-color)]]="i18n.language() === 'es'"
              class="cursor-pointer rounded-lg border border-[var(--surface-aux)] px-4 py-1.5 text-xs font-medium text-[var(--text-muted)]"
            >
              {{ i18n.t().settings.spanish }}
            </button>
            <button
              type="button"
              data-testid="settings-lang-en"
              (click)="selectLanguage('en')"
              [class.border-[var(--accent-color)]]="i18n.language() === 'en'"
              [class.text-[var(--accent-color)]]="i18n.language() === 'en'"
              class="cursor-pointer rounded-lg border border-[var(--surface-aux)] px-4 py-1.5 text-xs font-medium text-[var(--text-muted)]"
            >
              {{ i18n.t().settings.english }}
            </button>
          </div>
        </div>
      </div>

      <!-- Separador de Journaling (RF-USER-05) -->
      <div class="rounded-xl border border-[var(--surface-aux)] bg-[var(--bg-elevated)] p-5 space-y-4">
        <h3 class="text-sm font-semibold text-[var(--text-primary)]">
          {{ i18n.t().settings.journalTitle }}
        </h3>

        <div class="space-y-2">
          <span class="text-xs text-[var(--text-muted)]">
            {{ i18n.t().settings.separatorLabel }}
          </span>
          <div class="flex flex-wrap gap-2">
            @for (preset of separatorPresets; track preset.id) {
              <button
                type="button"
                (click)="applySeparator(preset.value)"
                [class.border-[var(--accent-color)]]="separatorDraft === preset.value"
                class="cursor-pointer rounded-lg border border-[var(--surface-aux)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
              >
                {{ preset.label }}
              </button>
            }
          </div>
        </div>

        <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label class="flex-1 space-y-1.5">
            <span class="text-xs text-[var(--text-muted)]">
              {{ i18n.t().settings.customSeparatorLabel }}
            </span>
            <input
              type="text"
              [(ngModel)]="separatorDraft"
              data-testid="settings-separator-input"
              class="w-full rounded-lg border border-[var(--surface-aux)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>
          <button
            type="button"
            data-testid="settings-save-separator"
            (click)="applySeparator(separatorDraft)"
            class="cursor-pointer rounded-lg border border-[var(--surface-aux)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-color)]"
          >
            {{ i18n.t().settings.applySeparatorBtn }}
          </button>
        </div>

        <div class="rounded-lg bg-[var(--bg-primary)] p-3 font-mono text-xs text-[var(--text-muted)]">
          <div class="mb-1 text-[10px] uppercase opacity-60">
            {{ i18n.t().settings.separatorPreview }}
          </div>
          <div class="truncate text-[var(--accent-color)]">14:30 {{ separatorDraft }}</div>
        </div>
      </div>

      <!-- Boveda Local y Reubicacion (TF-I1-04) -->
      <div class="rounded-xl border border-[var(--surface-aux)] bg-[var(--bg-elevated)] p-5 space-y-4">
        <h3 class="text-sm font-semibold text-[var(--text-primary)]">
          {{ i18n.t().settings.vaultTitle }}
        </h3>

        <div class="space-y-1">
          <span class="text-xs text-[var(--text-muted)]">
            {{ i18n.t().settings.activeVaultLabel }}
          </span>
          <p class="break-all rounded-lg bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]">
            {{ vaultStore.vaultPath() }}
          </p>
        </div>

        @if (!pendingRelocatePath()) {
          <button
            type="button"
            (click)="chooseRelocateFolder()"
            class="cursor-pointer rounded-lg border border-[var(--surface-aux)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-color)]"
          >
            {{ i18n.t().settings.relocateBtn }}
          </button>
        } @else {
          <div class="space-y-3 rounded-lg border border-[var(--accent-color)]/40 bg-[var(--bg-primary)] p-4">
            <p class="text-xs font-medium text-[var(--text-primary)]">
              {{ i18n.t().settings.relocateConfirmTitle }}
            </p>
            <p class="break-all font-mono text-xs text-[var(--accent-color)]">
              {{ pendingRelocatePath() }}
            </p>
            <div class="flex gap-2">
              <button
                type="button"
                (click)="confirmRelocate()"
                style="background-color: var(--accent-color); color: var(--bg-primary)"
                class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                {{ i18n.t().settings.confirmBtn }}
              </button>
              <button
                type="button"
                (click)="pendingRelocatePath.set(null)"
                class="cursor-pointer rounded-lg border border-[var(--surface-aux)] px-3 py-1.5 text-xs text-[var(--text-muted)]"
              >
                {{ i18n.t().settings.cancelBtn }}
              </button>
            </div>
          </div>
        }
      </div>
    </section>
    </div>
  `,
})
export class SettingsComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly userConfigStore = inject(UserConfigStoreService);
  readonly vaultStore = inject(VaultStoreService);

  readonly accentPresets = PRESET_ACCENT_COLORS;
  readonly separatorPresets = PRESET_SECTION_SEPARATORS;
  readonly savedNotice = signal(false);
  readonly pendingRelocatePath = signal<string | null>(null);

  usernameDraft = '';
  accentColorDraft = '#78A6C2';
  separatorDraft = '';

  constructor() {
    effect(() => {
      const cfg = this.userConfigStore.config();
      if (cfg) {
        this.usernameDraft = cfg.username;
        this.accentColorDraft = cfg.accentColor;
        this.separatorDraft = cfg.sectionSeparator;
      }
    });
  }

  async ngOnInit(): Promise<void> {
    if (!this.userConfigStore.config() && this.vaultStore.hasVault()) {
      await this.userConfigStore.load();
    }
  }

  async saveUsername(): Promise<void> {
    const trimmed = this.usernameDraft.trim();
    if (!trimmed) {
      return;
    }
    await this.userConfigStore.update({ username: trimmed });
    this.flashSavedNotice();
  }

  async selectAccentColor(color: string): Promise<void> {
    this.accentColorDraft = color;
    await this.userConfigStore.update({ accentColor: color });
    this.flashSavedNotice();
  }

  async selectLanguage(language: Language): Promise<void> {
    await this.userConfigStore.update({ language });
    this.flashSavedNotice();
  }

  async applySeparator(separator: string): Promise<void> {
    if (!separator.trim()) {
      return;
    }
    this.separatorDraft = separator;
    await this.userConfigStore.update({ sectionSeparator: separator });
    this.flashSavedNotice();
  }

  async chooseRelocateFolder(): Promise<void> {
    const selected = await this.vaultStore.selectFolder();
    if (selected && selected !== this.vaultStore.vaultPath()) {
      this.pendingRelocatePath.set(selected);
    }
  }

  async confirmRelocate(): Promise<void> {
    const target = this.pendingRelocatePath();
    if (!target) {
      return;
    }
    await this.vaultStore.relocateVault(target);
    this.pendingRelocatePath.set(null);
    this.flashSavedNotice();
  }

  private flashSavedNotice(): void {
    this.savedNotice.set(true);
    setTimeout(() => this.savedNotice.set(false), 2000);
  }
}
