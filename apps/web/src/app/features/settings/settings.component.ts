import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import {
  DEFAULT_GLASS_INTENSITY,
  PRESET_ACCENT_COLORS,
  PRESET_SECTION_SEPARATORS,
  type JournalFont,
  type Language,
  type SurfaceStyle,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { ThemeAccentService } from '../../core/services/theme-accent.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { VaultStoreService } from '../../core/services/vault-store.service';
import { FloatingInputComponent } from '../../shared/ui/floating-input.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { UserAvatarComponent } from '../../shared/ui/user-avatar.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FloatingInputComponent, SegmentedTabsComponent, LineIconComponent, UserAvatarComponent],
  host: { class: 'flex h-full min-w-0 flex-1 flex-col overflow-hidden' },
  template: `
    <div class="flex h-full flex-col overflow-hidden bg-transparent">
      <header class="flex h-14 shrink-0 items-center justify-between bg-transparent px-6">
        <div class="flex items-center gap-3">
          <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--accent-color)]">
            <app-line-icon name="settings" [size]="17" />
          </div>
          <div>
            <h2 class="text-sm font-bold text-[var(--text-primary)]">
              {{ i18n.t().settings.title }}
            </h2>
            <p class="hidden text-[11px] text-[var(--text-muted)] sm:block">
              {{ i18n.t().settings.subtitle }}
            </p>
          </div>
        </div>

        @if (userConfigStore.saving()) {
          <span class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--text-muted)]">
            {{ i18n.t().settings.saving }}
          </span>
        } @else if (savedNotice()) {
          <span class="rounded-full border border-[var(--accent-color)]/40 bg-[var(--surface-aux)]/25 px-3 py-1 font-mono text-[11px] font-semibold text-[var(--accent-color)]">
            ✓ {{ i18n.t().settings.saved }}
          </span>
        }
      </header>

      <div class="glass-canvas flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] px-6 py-6">
        <div class="mx-auto grid max-w-5xl grid-cols-1 gap-5 lg:grid-cols-2">
          <!-- Perfil y Bóveda -->
          <article class="bento-card flex flex-col justify-between gap-5 p-5">
            <div class="space-y-4">
              <div class="flex items-center gap-3">
                <app-user-avatar [username]="usernameDraft || 'C'" size="lg" />
                <div class="min-w-0">
                  <h3 class="text-sm font-bold text-[var(--text-primary)]">
                    {{ i18n.t().settings.profileTitle }}
                  </h3>
                  <p class="truncate font-mono text-[11px] text-[var(--text-muted)]">
                    {{ vaultShortName() }}
                  </p>
                </div>
              </div>

              <div class="flex items-end gap-2">
                <app-floating-input
                  class="flex-1"
                  [label]="i18n.t().settings.usernameLabel"
                  testId="settings-username-input"
                  [value]="usernameDraft"
                  (valueChange)="usernameDraft = $event"
                />
                <button
                  type="button"
                  (click)="saveUsername()"
                  data-testid="settings-save-username"
                  style="background-color: var(--accent-color); color: var(--bg-primary)"
                  class="h-[42px] shrink-0 cursor-pointer rounded-xl px-4 text-xs font-bold transition-transform active:scale-[0.98]"
                >
                  {{ i18n.t().settings.saveProfileBtn }}
                </button>
              </div>
            </div>

            <div class="space-y-2.5 border-t border-[var(--border-divider)] pt-4">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ i18n.t().settings.vaultTitle }}
                </span>
                @if (!pendingRelocatePath()) {
                  <button
                    type="button"
                    (click)="chooseRelocateFolder()"
                    class="glass-control cursor-pointer rounded-lg px-3 py-1 text-[11px] font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                  >
                    {{ i18n.t().settings.relocateBtn }}
                  </button>
                }
              </div>

              <p class="glass-well break-all rounded-xl px-3.5 py-2 font-mono text-[11px] text-[var(--text-muted)]">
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
          </article>

          <!-- Apariencia e Idioma -->
          <article class="bento-card flex flex-col justify-between gap-5 p-5">
            <div class="space-y-4">
              <h3 class="text-sm font-bold text-[var(--text-primary)]">
                {{ i18n.t().settings.appearanceTitle }}
              </h3>

              <div class="space-y-2">
                <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ i18n.t().settings.accentColorLabel }}
                </p>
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
              </div>

              <div class="space-y-2.5 border-t border-[var(--border-divider)] pt-4">
                <div class="flex items-center justify-between gap-2">
                  <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {{ i18n.t().settings.glassIntensityLabel }}
                  </p>
                  <span
                    data-testid="settings-glass-value"
                    class="font-mono text-[11px] font-bold text-[var(--accent-color)]"
                  >
                    {{
                      themeAccent.glassIntensity() === 0
                        ? i18n.t().settings.glassPresetSolid + ' · 0%'
                        : themeAccent.glassIntensity() + '%'
                    }}
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  data-testid="settings-glass-slider"
                  [value]="themeAccent.glassIntensity()"
                  (input)="onGlassIntensityInput($any($event.target).value)"
                  (change)="commitGlassIntensity($any($event.target).value)"
                  [style.background]="glassSliderTrack()"
                  class="cadenze-range w-full cursor-pointer"
                />

                <div class="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <button
                    type="button"
                    (click)="commitGlassIntensity(0)"
                    [class.text-[var(--accent-color)]]="themeAccent.glassIntensity() === 0"
                    [class.font-bold]="themeAccent.glassIntensity() === 0"
                    class="cursor-pointer text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {{ i18n.t().settings.glassPresetSolid }} (0%)
                  </button>
                  <button
                    type="button"
                    (click)="commitGlassIntensity(defaultGlassIntensity)"
                    [class.text-[var(--accent-color)]]="themeAccent.glassIntensity() === defaultGlassIntensity"
                    [class.font-bold]="themeAccent.glassIntensity() === defaultGlassIntensity"
                    class="cursor-pointer text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {{ i18n.t().settings.glassPresetBalanced }} ({{ defaultGlassIntensity }}%)
                  </button>
                  <button
                    type="button"
                    (click)="commitGlassIntensity(100)"
                    [class.text-[var(--accent-color)]]="themeAccent.glassIntensity() === 100"
                    [class.font-bold]="themeAccent.glassIntensity() === 100"
                    class="cursor-pointer text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {{ i18n.t().settings.glassPresetMax }} (100%)
                  </button>
                </div>

                <p class="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {{ i18n.t().settings.surfaceStyleHint }}
                </p>
              </div>

              <div class="space-y-2 border-t border-[var(--border-divider)] pt-4">
                <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ i18n.t().settings.languageLabel }}
                </p>
                <app-segmented-tabs
                  [tabs]="languageTabs()"
                  [activeId]="i18n.language()"
                  (selectTab)="selectLanguage($any($event))"
                />
              </div>

              <div class="space-y-3 border-t border-[var(--border-divider)] pt-4">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <app-line-icon
                      [name]="soundEffects.enabled() ? 'volume-on' : 'volume-off'"
                      [size]="15"
                      class="text-[var(--accent-color)]"
                    />
                    <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {{ i18n.t().settings.soundLabel }}
                    </p>
                  </div>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="settings-sound-preview"
                      (click)="previewSound()"
                      class="glass-control cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--accent-color)]"
                    >
                      {{ i18n.t().settings.soundPreviewBtn }}
                    </button>
                    <button
                      type="button"
                      data-testid="settings-sound-toggle"
                      (click)="toggleSoundEffects()"
                      [style.background-color]="soundEffects.enabled() ? 'var(--accent-color)' : ''"
                      [style.color]="soundEffects.enabled() ? 'var(--bg-primary)' : ''"
                      class="glass-control cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold transition-colors"
                    >
                      {{ soundEffects.enabled() ? i18n.t().settings.soundOn : i18n.t().settings.soundOff }}
                    </button>
                  </div>
                </div>

                <div class="flex items-center gap-3">
                  <span class="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {{ i18n.t().settings.soundVolumeLabel }}
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    data-testid="settings-sound-volume"
                    [disabled]="!soundEffects.enabled()"
                    [value]="soundEffects.volume()"
                    (input)="onSoundVolumeInput($any($event.target).value)"
                    (change)="commitSoundVolume($any($event.target).value)"
                    [style.background]="soundSliderTrack()"
                    class="cadenze-range flex-1 cursor-pointer disabled:opacity-40"
                  />
                  <span class="w-9 text-right font-mono text-[11px] font-bold text-[var(--accent-color)]">
                    {{ soundEffects.volume() }}%
                  </span>
                </div>

                <p class="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {{ i18n.t().settings.soundHint }}
                </p>
              </div>
            </div>

            <div class="glass-well flex items-center justify-between gap-3 rounded-xl px-4 py-3">
              <div class="min-w-0">
                <p class="text-xs font-semibold text-[var(--text-primary)]">
                  {{ i18n.t().settings.shortcutsCardTitle }}
                </p>
                <p class="text-[11px] text-[var(--text-muted)]">
                  {{ i18n.t().settings.shortcutsCardHint }}
                </p>
              </div>
              <button
                type="button"
                (click)="shortcuts.toggleShortcutsModal()"
                class="glass-control flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
              >
                <app-line-icon name="keyboard" [size]="14" />
                <span>{{ shortcuts.modKeyLabel }}/</span>
              </button>
            </div>
          </article>

          <!-- Diario y Tipografía (ancho completo) -->
          <article class="bento-card space-y-5 p-5 lg:col-span-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <app-line-icon name="journal" [size]="17" class="text-[var(--accent-color)]" />
                <h3 class="text-sm font-bold text-[var(--text-primary)]">
                  {{ i18n.t().settings.journalTitle }}
                </h3>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <!-- Tipografía del diario -->
              <div class="space-y-3">
                <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ i18n.t().settings.journalFontLabel }}
                </p>

                <app-segmented-tabs
                  [tabs]="journalFontTabs()"
                  [activeId]="journalFontDraft"
                  (selectTab)="selectJournalFont($any($event))"
                />

                <div
                  class="glass-well rounded-xl p-4"
                  [style.font-family]="journalFontDraft === 'mono' ? 'var(--font-mono)' : 'var(--font-sans)'"
                >
                  <p class="font-mono text-[11px] font-semibold text-[var(--accent-color)]">
                    14:30 {{ separatorDraft || '_' }}
                  </p>
                  <p class="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                    {{ i18n.t().settings.journalFontSample }}
                  </p>
                </div>
              </div>

              <!-- Separador de secciones -->
              <div class="space-y-3">
                <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ i18n.t().settings.separatorLabel }}
                </p>

                <div class="flex flex-wrap gap-2">
                  @for (preset of separatorPresets; track preset.id) {
                    <button
                      type="button"
                      (click)="applySeparator(preset.value)"
                      [class.border-[var(--accent-color)]]="separatorDraft === preset.value"
                      [class.text-[var(--accent-color)]]="separatorDraft === preset.value"
                      class="glass-control cursor-pointer rounded-lg px-3 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)]"
                    >
                      {{ preset.label }}
                    </button>
                  }
                </div>

                <div class="flex items-end gap-2 pt-1">
                  <app-floating-input
                    class="flex-1"
                    [label]="i18n.t().settings.customSeparatorLabel"
                    testId="settings-separator-input"
                    [monoValue]="true"
                    [value]="separatorDraft"
                    (valueChange)="separatorDraft = $event"
                  />
                  <button
                    type="button"
                    data-testid="settings-save-separator"
                    (click)="applySeparator(separatorDraft)"
                    class="glass-control h-[42px] shrink-0 cursor-pointer rounded-xl px-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                  >
                    {{ i18n.t().settings.applySeparatorBtn }}
                  </button>
                </div>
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
  readonly themeAccent = inject(ThemeAccentService);
  readonly soundEffects = inject(SoundEffectsService);

  readonly soundSliderTrack = computed(() => {
    const pct = this.soundEffects.volume();
    return `linear-gradient(to right, var(--accent-color) 0%, var(--accent-color) ${pct}%, var(--bg-elevated) ${pct}%, var(--bg-elevated) 100%)`;
  });
  readonly userConfigStore = inject(UserConfigStoreService);
  readonly vaultStore = inject(VaultStoreService);

  readonly accentPresets = PRESET_ACCENT_COLORS;
  readonly separatorPresets = PRESET_SECTION_SEPARATORS;
  readonly defaultGlassIntensity = DEFAULT_GLASS_INTENSITY;
  readonly savedNotice = signal(false);
  readonly pendingRelocatePath = signal<string | null>(null);

  usernameDraft = '';
  accentColorDraft = '#78A6C2';
  separatorDraft = '';
  journalFontDraft: JournalFont = 'sans';

  readonly glassSliderTrack = computed(() => {
    const pct = this.themeAccent.glassIntensity();
    return `linear-gradient(to right, var(--accent-color) 0%, var(--accent-color) ${pct}%, rgba(238, 227, 225, 0.14) ${pct}%, rgba(238, 227, 225, 0.14) 100%)`;
  });

  readonly vaultShortName = computed(() => {
    const raw = this.vaultStore.vaultPath();
    if (!raw) return '—';
    const parts = raw.split(/[\\/]/).filter(Boolean);
    return parts[parts.length - 1] ?? raw;
  });

  readonly surfaceStyleTabs = computed((): SegmentedTabItem[] => [
    { id: 'glass', label: this.i18n.t().settings.surfaceStyleGlass },
    { id: 'solid', label: this.i18n.t().settings.surfaceStyleSolid },
  ]);

  readonly languageTabs = computed((): SegmentedTabItem[] => [
    { id: 'es', label: this.i18n.t().settings.spanish },
    { id: 'en', label: this.i18n.t().settings.english },
  ]);

  readonly journalFontTabs = computed((): SegmentedTabItem[] => [
    { id: 'sans', label: this.i18n.t().settings.journalFontPrimary },
    { id: 'mono', label: this.i18n.t().settings.journalFontSecondary },
  ]);

  constructor() {
    effect(() => {
      const cfg = this.userConfigStore.config();
      if (cfg) {
        this.usernameDraft = cfg.username;
        this.accentColorDraft = cfg.accentColor;
        this.separatorDraft = cfg.sectionSeparator;
        this.journalFontDraft = cfg.journalFont ?? 'sans';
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

  onGlassIntensityInput(raw: string | number): void {
    this.themeAccent.setGlassIntensity(Number(raw));
  }

  async commitGlassIntensity(raw: string | number): Promise<void> {
    const intensity = Math.max(0, Math.min(100, Math.round(Number(raw))));
    const surfaceStyle: SurfaceStyle = intensity === 0 ? 'solid' : 'glass';
    this.themeAccent.setGlassIntensity(intensity);
    await this.userConfigStore.update({ glassIntensity: intensity, surfaceStyle });
    this.flashSavedNotice();
  }

  async selectSurfaceStyle(surfaceStyle: SurfaceStyle): Promise<void> {
    await this.commitGlassIntensity(surfaceStyle === 'solid' ? 0 : DEFAULT_GLASS_INTENSITY);
  }

  async selectLanguage(language: Language): Promise<void> {
    this.soundEffects.play('ui.select');
    await this.userConfigStore.update({ language });
    this.flashSavedNotice();
  }

  async toggleSoundEffects(): Promise<void> {
    const next = !this.soundEffects.enabled();
    this.soundEffects.setEnabled(next);
    if (next) {
      this.soundEffects.preview();
    }
    await this.userConfigStore.update({ soundEffectsEnabled: next });
    this.flashSavedNotice();
  }

  onSoundVolumeInput(raw: string | number): void {
    this.soundEffects.setVolume(Number(raw));
  }

  async commitSoundVolume(raw: string | number): Promise<void> {
    const volume = Math.max(0, Math.min(100, Math.round(Number(raw))));
    this.soundEffects.setVolume(volume);
    this.soundEffects.preview(volume);
    await this.userConfigStore.update({ soundVolume: volume });
    this.flashSavedNotice();
  }

  previewSound(): void {
    this.soundEffects.preview();
  }

  async selectJournalFont(journalFont: JournalFont): Promise<void> {
    this.journalFontDraft = journalFont;
    await this.userConfigStore.update({ journalFont });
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
