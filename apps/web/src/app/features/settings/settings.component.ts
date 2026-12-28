import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import {
  DEFAULT_GLASS_INTENSITY,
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
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SettingsAppearanceCardComponent } from './settings-appearance-card.component';
import { SettingsJournalCardComponent } from './settings-journal-card.component';
import { SettingsProfileCardComponent } from './settings-profile-card.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    LineIconComponent,
    SettingsProfileCardComponent,
    SettingsAppearanceCardComponent,
    SettingsJournalCardComponent,
  ],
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
          <app-settings-profile-card
            [usernameDraft]="usernameDraft"
            [vaultShortName]="vaultShortName()"
            [vaultPath]="vaultStore.vaultPath()"
            [pendingRelocatePath]="pendingRelocatePath()"
            (usernameDraftChange)="usernameDraft = $event"
            (saveUsername)="saveUsername()"
            (chooseRelocate)="chooseRelocateFolder()"
            (confirmRelocate)="confirmRelocate()"
            (cancelRelocate)="pendingRelocatePath.set(null)"
          />

          <app-settings-appearance-card
            [accentColorDraft]="accentColorDraft"
            [glassIntensity]="themeAccent.glassIntensity()"
            [soundEnabled]="soundEffects.enabled()"
            [soundVolume]="soundEffects.volume()"
            [modKeyLabel]="shortcuts.modKeyLabel"
            (accentColorInput)="onAccentColorInput($event)"
            (selectAccentColor)="selectAccentColor($event)"
            (glassIntensityInput)="onGlassIntensityInput($event)"
            (glassIntensityCommit)="commitGlassIntensity($event)"
            (selectLanguage)="selectLanguage($event)"
            (toggleSound)="toggleSoundEffects()"
            (soundVolumeInput)="onSoundVolumeInput($event)"
            (soundVolumeCommit)="commitSoundVolume($event)"
            (previewSound)="previewSound()"
            (openShortcuts)="shortcuts.toggleShortcutsModal()"
          />

          <app-settings-journal-card
            class="lg:col-span-2"
            [journalFontDraft]="journalFontDraft"
            [separatorDraft]="separatorDraft"
            (selectJournalFont)="selectJournalFont($event)"
            (separatorDraftChange)="separatorDraft = $event"
            (applySeparator)="applySeparator($event)"
          />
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
  readonly userConfigStore = inject(UserConfigStoreService);
  readonly vaultStore = inject(VaultStoreService);

  readonly savedNotice = signal(false);
  readonly pendingRelocatePath = signal<string | null>(null);

  usernameDraft = '';
  accentColorDraft = '#78A6C2';
  separatorDraft = '';
  journalFontDraft: JournalFont = 'sans';

  readonly vaultShortName = computed(() => this.vaultStore.vaultName() || '—');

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

  onAccentColorInput(color: string): void {
    this.accentColorDraft = color;
    this.themeAccent.setAccentColor(color);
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
