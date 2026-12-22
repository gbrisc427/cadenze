import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import {
  PRESET_ACCENT_COLORS,
  PRESET_SECTION_SEPARATORS,
  type Language,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { VaultStoreService } from '../../core/services/vault-store.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  host: { class: 'flex h-full min-w-0 flex-1 flex-col overflow-hidden' },
  template: `
    <div class="flex h-full flex-col overflow-hidden bg-[var(--bg-primary)]">
      <header class="flex h-12 shrink-0 items-center justify-between border-b-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-6">
        <h2 class="text-sm font-bold text-[var(--text-primary)]">
          {{ i18n.t().settings.title }}
        </h2>

        @if (userConfigStore.saving()) {
          <span class="font-mono text-xs font-semibold text-[var(--text-muted)]">
            {{ i18n.t().settings.saving }}
          </span>
        } @else if (savedNotice()) {
          <span class="font-mono text-xs font-semibold text-[var(--accent-color)]">
            ✓ {{ i18n.t().settings.saved }}
          </span>
        }
      </header>

      <div class="flex-1 overflow-y-auto px-6 py-6">
        <div class="mx-auto grid max-w-5xl grid-cols-1 gap-4 lg:grid-cols-2">
          <!-- Perfil -->
          <article class="bento-card p-5 space-y-4">
            <div class="flex items-center gap-3">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface-aux)] font-mono text-sm font-bold uppercase text-[var(--text-primary)]">
                {{ (usernameDraft || 'C').slice(0, 1) }}
              </div>
              <div>
                <h3 class="text-sm font-bold text-[var(--text-primary)]">
                  {{ i18n.t().settings.profileTitle }}
                </h3>
                <p class="font-mono text-[11px] text-[var(--text-muted)]">
                  {{ vaultShortName() }}
                </p>
              </div>
            </div>

            <div class="flex items-end gap-2">
              <input
                type="text"
                [value]="usernameDraft"
                (input)="usernameDraft = $any($event.target).value"
                data-testid="settings-username-input"
                class="flex-1 rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
              <button
                type="button"
                (click)="saveUsername()"
                data-testid="settings-save-username"
                style="background-color: var(--accent-color); color: var(--bg-primary)"
                class="cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition-transform active:scale-[0.98]"
              >
                {{ i18n.t().settings.saveProfileBtn }}
              </button>
            </div>
          </article>

          <!-- Apariencia e Idioma -->
          <article class="bento-card p-5 space-y-4">
            <h3 class="text-sm font-bold text-[var(--text-primary)]">
              {{ i18n.t().settings.appearanceTitle }}
            </h3>

            <div class="flex flex-wrap items-center gap-2.5">
              @for (color of accentPresets; track color) {
                <button
                  type="button"
                  (click)="selectAccentColor(color)"
                  [attr.aria-label]="color"
                  [style.background-color]="color"
                  [class.ring-2]="accentColorDraft.toLowerCase() === color.toLowerCase()"
                  class="h-7 w-7 cursor-pointer rounded-full ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-card)] transition-transform hover:scale-110"
                ></button>
              }

              <input
                type="color"
                [value]="accentColorDraft"
                (change)="selectAccentColor($any($event.target).value)"
                class="h-7 w-10 cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-transparent"
              />
              <span class="font-mono text-xs text-[var(--text-muted)]">{{ accentColorDraft }}</span>
            </div>

            <div class="grid grid-cols-2 gap-1.5 rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-1.5">
              <button
                type="button"
                data-testid="settings-lang-es"
                (click)="selectLanguage('es')"
                [class.bg-[var(--bg-elevated)]]="i18n.language() === 'es'"
                [class.text-[var(--text-primary)]]="i18n.language() === 'es'"
                class="cursor-pointer rounded-lg px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
              >
                {{ i18n.t().settings.spanish }}
              </button>
              <button
                type="button"
                data-testid="settings-lang-en"
                (click)="selectLanguage('en')"
                [class.bg-[var(--bg-elevated)]]="i18n.language() === 'en'"
                [class.text-[var(--text-primary)]]="i18n.language() === 'en'"
                class="cursor-pointer rounded-lg px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
              >
                {{ i18n.t().settings.english }}
              </button>
            </div>
          </article>

          <!-- Separador de Diario -->
          <article class="bento-card p-5 space-y-3.5">
            <h3 class="text-sm font-bold text-[var(--text-primary)]">
              {{ i18n.t().settings.journalTitle }}
            </h3>

            <div class="flex flex-wrap gap-2">
              @for (preset of separatorPresets; track preset.id) {
                <button
                  type="button"
                  (click)="applySeparator(preset.value)"
                  [class.border-[var(--accent-color)]]="separatorDraft === preset.value"
                  [class.text-[var(--accent-color)]]="separatorDraft === preset.value"
                  class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)]"
                >
                  {{ preset.label }}
                </button>
              }
            </div>

            <div class="flex items-end gap-2">
              <input
                type="text"
                [value]="separatorDraft"
                (input)="separatorDraft = $any($event.target).value"
                data-testid="settings-separator-input"
                class="flex-1 rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
              <button
                type="button"
                data-testid="settings-save-separator"
                (click)="applySeparator(separatorDraft)"
                class="cursor-pointer rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
              >
                {{ i18n.t().settings.applySeparatorBtn }}
              </button>
            </div>

            <div class="truncate rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 font-mono text-xs text-[var(--accent-color)]">
              14:30 {{ separatorDraft }}
            </div>
          </article>

          <!-- Boveda + Atajos -->
          <article class="bento-card p-5 space-y-4">
            <div class="space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-bold text-[var(--text-primary)]">
                  {{ i18n.t().settings.vaultTitle }}
                </h3>
                @if (!pendingRelocatePath()) {
                  <button
                    type="button"
                    (click)="chooseRelocateFolder()"
                    class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                  >
                    {{ i18n.t().settings.relocateBtn }}
                  </button>
                }
              </div>

              <p class="break-all rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 font-mono text-[11px] text-[var(--text-muted)]">
                {{ vaultStore.vaultPath() }}
              </p>

              @if (pendingRelocatePath()) {
                <div class="space-y-2 rounded-xl border-[1.5px] border-[var(--accent-color)] bg-[var(--bg-primary)] p-3">
                  <p class="break-all font-mono text-xs text-[var(--accent-color)]">
                    {{ pendingRelocatePath() }}
                  </p>
                  <div class="flex gap-2">
                    <button
                      type="button"
                      (click)="confirmRelocate()"
                      style="background-color: var(--accent-color); color: var(--bg-primary)"
                      class="cursor-pointer rounded-lg px-3 py-1 text-xs font-bold"
                    >
                      {{ i18n.t().settings.confirmBtn }}
                    </button>
                    <button
                      type="button"
                      (click)="pendingRelocatePath.set(null)"
                      class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)]"
                    >
                      {{ i18n.t().settings.cancelBtn }}
                    </button>
                  </div>
                </div>
              }
            </div>

            <div class="grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3.5 font-mono text-[11px] text-[var(--text-muted)]">
              <div class="flex items-center justify-between rounded-lg bg-[var(--bg-primary)] px-2.5 py-1.5">
                <span>Nav</span>
                <span class="kbd-key">{{ shortcuts.modKeyLabel }}1–3</span>
              </div>
              <div class="flex items-center justify-between rounded-lg bg-[var(--bg-primary)] px-2.5 py-1.5">
                <span>⌘K</span>
                <span class="kbd-key">{{ shortcuts.modKeyLabel }}K</span>
              </div>
              <div class="flex items-center justify-between rounded-lg bg-[var(--bg-primary)] px-2.5 py-1.5">
                <span>{{ i18n.t().journal.journalsLabel }}</span>
                <span class="kbd-key">{{ shortcuts.modKeyLabel }}B</span>
              </div>
              <div class="flex items-center justify-between rounded-lg bg-[var(--bg-primary)] px-2.5 py-1.5">
                <span>Panel</span>
                <span class="kbd-key">{{ shortcuts.modKeyLabel }}I</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  `,
})
export class SettingsComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly shortcuts = inject(KeyboardShortcutsService);
  readonly userConfigStore = inject(UserConfigStoreService);
  readonly vaultStore = inject(VaultStoreService);

  readonly accentPresets = PRESET_ACCENT_COLORS;
  readonly separatorPresets = PRESET_SECTION_SEPARATORS;
  readonly savedNotice = signal(false);
  readonly pendingRelocatePath = signal<string | null>(null);

  usernameDraft = '';
  accentColorDraft = '#78A6C2';
  separatorDraft = '';

  readonly vaultShortName = computed(() => {
    const raw = this.vaultStore.vaultPath();
    if (!raw) return '—';
    const parts = raw.split(/[\\/]/).filter(Boolean);
    return parts[parts.length - 1] ?? raw;
  });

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
