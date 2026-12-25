import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { LineIconComponent } from './line-icon.component';

interface ShortcutRow {
  label: string;
  description: string;
  keys: string[];
}

interface ShortcutGroup {
  title: string;
  rows: ShortcutRow[];
}

@Component({
  selector: 'app-shortcuts-modal',
  standalone: true,
  imports: [LineIconComponent],
  template: `
    @if (shortcuts.shortcutsModalOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
        (click)="shortcuts.shortcutsModalOpen.set(false)"
      >
        <div
          class="animate-popover flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)]"
          (click)="$event.stopPropagation()"
        >
          <div class="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
            <div class="flex items-center gap-2.5">
              <app-line-icon name="keyboard" [size]="18" class="text-[var(--accent-color)]" />
              <div>
                <h3 class="text-sm font-bold text-[var(--text-primary)]">
                  {{ i18n.t().ui.shortcutsTitle }}
                </h3>
                <p class="text-[11px] text-[var(--text-muted)]">
                  {{ i18n.t().ui.shortcutsSubtitle }}
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="shortcuts.shortcutsModalOpen.set(false)"
              class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              aria-label="Close"
            >
              <app-line-icon name="close" [size]="15" />
            </button>
          </div>

          <div class="space-y-5 overflow-y-auto px-5 py-4">
            @for (group of groups(); track group.title) {
              <section class="space-y-2">
                <h4 class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {{ group.title }}
                </h4>
                <ul class="space-y-1.5">
                  @for (row of group.rows; track row.label) {
                    <li class="flex items-center justify-between gap-4 rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5">
                      <div class="min-w-0">
                        <p class="text-xs font-semibold text-[var(--text-primary)]">{{ row.label }}</p>
                        <p class="text-[11px] text-[var(--text-muted)]">{{ row.description }}</p>
                      </div>
                      <div class="flex shrink-0 items-center gap-1.5">
                        @for (key of row.keys; track key) {
                          <span class="kbd-key" [class.kbd-key-active]="isKeyPressed(key)">
                            {{ key }}
                          </span>
                        }
                      </div>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class ShortcutsModalComponent {
  readonly i18n = inject(I18nService);
  readonly shortcuts = inject(KeyboardShortcutsService);

  private readonly pressedKeys = signal<Set<string>>(new Set());

  readonly groups = computed((): ShortcutGroup[] => {
    const mod = this.shortcuts.modKeyLabel;
    const t = this.i18n.t().ui;
    return [
      {
        title: t.shortcutsGroupNav,
        rows: [
          { label: t.shortcutNavDashboard, description: t.shortcutNavDashboardDesc, keys: [mod, '1'] },
          { label: t.shortcutNavHabits, description: t.shortcutNavHabitsDesc, keys: [mod, '2'] },
          { label: t.shortcutNavStates, description: t.shortcutNavStatesDesc, keys: [mod, '3'] },
          { label: t.shortcutNavGoals, description: t.shortcutNavGoalsDesc, keys: [mod, '4'] },
          { label: t.shortcutNavAnalytics, description: t.shortcutNavAnalyticsDesc, keys: [mod, '5'] },
          { label: t.shortcutNavManual, description: t.shortcutNavManualDesc, keys: [mod, '6'] },
          { label: t.shortcutNavSettings, description: t.shortcutNavSettingsDesc, keys: [mod, ','] },
        ],
      },
      {
        title: t.shortcutsGroupJournal,
        rows: [
          { label: t.shortcutNewSection, description: t.shortcutNewSectionDesc, keys: [mod, '⇧', 'N'] },
          { label: t.shortcutToggleLeft, description: t.shortcutToggleLeftDesc, keys: [mod, 'B'] },
          { label: t.shortcutToggleRight, description: t.shortcutToggleRightDesc, keys: [mod, 'I'] },
        ],
      },
      {
        title: t.shortcutsGroupSystem,
        rows: [
          { label: t.shortcutPalette, description: t.shortcutPaletteDesc, keys: [mod, 'K'] },
          { label: t.shortcutHelp, description: t.shortcutHelpDesc, keys: [mod, '/'] },
          { label: t.shortcutEscape, description: t.shortcutEscapeDesc, keys: ['ESC'] },
        ],
      },
    ];
  });

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (!this.shortcuts.shortcutsModalOpen()) return;
    this.pressedKeys.update((prev) => {
      const next = new Set(prev);
      next.add(this.normalizeKey(event.key));
      if (event.metaKey || event.ctrlKey) next.add(this.shortcuts.modKeyLabel);
      if (event.shiftKey) next.add('⇧');
      return next;
    });
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent): void {
    if (!this.shortcuts.shortcutsModalOpen()) return;
    this.pressedKeys.update((prev) => {
      const next = new Set(prev);
      next.delete(this.normalizeKey(event.key));
      if (!event.metaKey && !event.ctrlKey) next.delete(this.shortcuts.modKeyLabel);
      if (!event.shiftKey) next.delete('⇧');
      return next;
    });
  }

  isKeyPressed(key: string): boolean {
    return this.pressedKeys().has(key);
  }

  private normalizeKey(key: string): string {
    if (key === 'Escape') return 'ESC';
    return key.length === 1 ? key.toUpperCase() : key;
  }
}
