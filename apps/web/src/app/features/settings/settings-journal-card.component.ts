import { Component, computed, inject, input, output } from '@angular/core';
import { PRESET_SECTION_SEPARATORS, type JournalFont } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { FloatingInputComponent } from '../../shared/ui/floating-input.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';

@Component({
  selector: 'app-settings-journal-card',
  standalone: true,
  imports: [FloatingInputComponent, LineIconComponent, SegmentedTabsComponent],
  template: `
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
        <div class="space-y-3">
          <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().settings.journalFontLabel }}
          </p>

          <app-segmented-tabs
            [tabs]="journalFontTabs()"
            [activeId]="journalFontDraft()"
            (selectTab)="selectJournalFont.emit($any($event))"
          />

          <div
            class="glass-well rounded-xl p-4"
            [style.font-family]="journalFontDraft() === 'mono' ? 'var(--font-mono)' : 'var(--font-sans)'"
          >
            <p class="font-mono text-[11px] font-semibold text-[var(--accent-color)]">
              14:30 {{ separatorDraft() || '_' }}
            </p>
            <p class="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
              {{ i18n.t().settings.journalFontSample }}
            </p>
          </div>
        </div>

        <div class="space-y-3">
          <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().settings.separatorLabel }}
          </p>

          <div class="flex flex-wrap gap-2">
            @for (preset of separatorPresets; track preset.id) {
              <button
                type="button"
                (click)="applySeparator.emit(preset.value)"
                [class.border-[var(--accent-color)]]="separatorDraft() === preset.value"
                [class.text-[var(--accent-color)]]="separatorDraft() === preset.value"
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
              [value]="separatorDraft()"
              (valueChange)="separatorDraftChange.emit($event)"
            />
            <button
              type="button"
              data-testid="settings-save-separator"
              (click)="applySeparator.emit(separatorDraft())"
              class="glass-control h-[42px] shrink-0 cursor-pointer rounded-xl px-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
            >
              {{ i18n.t().settings.applySeparatorBtn }}
            </button>
          </div>
        </div>
      </div>
    </article>
  `,
})
export class SettingsJournalCardComponent {
  readonly i18n = inject(I18nService);

  readonly separatorPresets = PRESET_SECTION_SEPARATORS;

  readonly journalFontDraft = input.required<JournalFont>();
  readonly separatorDraft = input.required<string>();

  readonly selectJournalFont = output<JournalFont>();
  readonly separatorDraftChange = output<string>();
  readonly applySeparator = output<string>();

  readonly journalFontTabs = computed((): SegmentedTabItem[] => [
    { id: 'sans', label: this.i18n.t().settings.journalFontPrimary },
    { id: 'mono', label: this.i18n.t().settings.journalFontSecondary },
  ]);
}
