import { Component, computed, inject, input, output } from '@angular/core';
import {
  DEFAULT_GLASS_INTENSITY,
  PRESET_ACCENT_COLORS,
  type Language,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';

@Component({
  selector: 'app-settings-appearance-card',
  standalone: true,
  imports: [LineIconComponent, SegmentedTabsComponent],
  template: `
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
                (click)="selectAccentColor.emit(color)"
                [attr.aria-label]="color"
                [style.background-color]="color"
                [class.ring-2]="accentColorDraft().toLowerCase() === color.toLowerCase()"
                class="h-7 w-7 cursor-pointer rounded-full ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-card)] transition-transform hover:scale-110"
              ></button>
            }

            <input
              type="color"
              [value]="accentColorDraft()"
              (change)="selectAccentColor.emit($any($event.target).value)"
              class="h-7 w-10 cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-transparent"
            />
            <span class="font-mono text-xs text-[var(--text-muted)]">{{ accentColorDraft() }}</span>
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
                glassIntensity() === 0
                  ? i18n.t().settings.glassPresetSolid + ' · 0%'
                  : glassIntensity() + '%'
              }}
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="100"
            step="1"
            data-testid="settings-glass-slider"
            [value]="glassIntensity()"
            (input)="glassIntensityInput.emit($any($event.target).value)"
            (change)="glassIntensityCommit.emit($any($event.target).value)"
            [style.background]="glassSliderTrack()"
            class="cadenze-range w-full cursor-pointer"
          />

          <div class="flex items-center justify-between gap-2 font-mono text-[10px]">
            <button
              type="button"
              (click)="glassIntensityCommit.emit(0)"
              [class.text-[var(--accent-color)]]="glassIntensity() === 0"
              [class.font-bold]="glassIntensity() === 0"
              class="cursor-pointer text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              {{ i18n.t().settings.glassPresetSolid }} (0%)
            </button>
            <button
              type="button"
              (click)="glassIntensityCommit.emit(defaultGlassIntensity)"
              [class.text-[var(--accent-color)]]="glassIntensity() === defaultGlassIntensity"
              [class.font-bold]="glassIntensity() === defaultGlassIntensity"
              class="cursor-pointer text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              {{ i18n.t().settings.glassPresetBalanced }} ({{ defaultGlassIntensity }}%)
            </button>
            <button
              type="button"
              (click)="glassIntensityCommit.emit(100)"
              [class.text-[var(--accent-color)]]="glassIntensity() === 100"
              [class.font-bold]="glassIntensity() === 100"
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
            (selectTab)="selectLanguage.emit($any($event))"
          />
        </div>

        <div class="space-y-3 border-t border-[var(--border-divider)] pt-4">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <app-line-icon
                [name]="soundEnabled() ? 'volume-on' : 'volume-off'"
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
                (click)="previewSound.emit()"
                class="glass-control cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--accent-color)]"
              >
                {{ i18n.t().settings.soundPreviewBtn }}
              </button>
              <button
                type="button"
                data-testid="settings-sound-toggle"
                (click)="toggleSound.emit()"
                [style.background-color]="soundEnabled() ? 'var(--accent-color)' : ''"
                [style.color]="soundEnabled() ? 'var(--bg-primary)' : ''"
                class="glass-control cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold transition-colors"
              >
                {{ soundEnabled() ? i18n.t().settings.soundOn : i18n.t().settings.soundOff }}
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
              [disabled]="!soundEnabled()"
              [value]="soundVolume()"
              (input)="soundVolumeInput.emit($any($event.target).value)"
              (change)="soundVolumeCommit.emit($any($event.target).value)"
              [style.background]="soundSliderTrack()"
              class="cadenze-range flex-1 cursor-pointer disabled:opacity-40"
            />
            <span class="w-9 text-right font-mono text-[11px] font-bold text-[var(--accent-color)]">
              {{ soundVolume() }}%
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
          (click)="openShortcuts.emit()"
          class="glass-control flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
        >
          <app-line-icon name="keyboard" [size]="14" />
          <span>{{ modKeyLabel() }}/</span>
        </button>
      </div>
    </article>
  `,
})
export class SettingsAppearanceCardComponent {
  readonly i18n = inject(I18nService);

  readonly accentPresets = PRESET_ACCENT_COLORS;
  readonly defaultGlassIntensity = DEFAULT_GLASS_INTENSITY;

  readonly accentColorDraft = input.required<string>();
  readonly glassIntensity = input.required<number>();
  readonly soundEnabled = input.required<boolean>();
  readonly soundVolume = input.required<number>();
  readonly modKeyLabel = input.required<string>();

  readonly selectAccentColor = output<string>();
  readonly glassIntensityInput = output<string | number>();
  readonly glassIntensityCommit = output<string | number>();
  readonly selectLanguage = output<Language>();
  readonly toggleSound = output<void>();
  readonly soundVolumeInput = output<string | number>();
  readonly soundVolumeCommit = output<string | number>();
  readonly previewSound = output<void>();
  readonly openShortcuts = output<void>();

  readonly glassSliderTrack = computed(() => {
    const pct = this.glassIntensity();
    return `linear-gradient(to right, var(--accent-color) 0%, var(--accent-color) ${pct}%, rgba(238, 227, 225, 0.14) ${pct}%, rgba(238, 227, 225, 0.14) 100%)`;
  });

  readonly soundSliderTrack = computed(() => {
    const pct = this.soundVolume();
    return `linear-gradient(to right, var(--accent-color) 0%, var(--accent-color) ${pct}%, var(--bg-elevated) ${pct}%, var(--bg-elevated) 100%)`;
  });

  readonly languageTabs = computed((): SegmentedTabItem[] => [
    { id: 'es', label: this.i18n.t().settings.spanish },
    { id: 'en', label: this.i18n.t().settings.english },
  ]);
}
