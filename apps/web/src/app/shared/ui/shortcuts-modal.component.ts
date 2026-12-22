import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';

@Component({
  selector: 'app-shortcuts-modal',
  standalone: true,
  template: `
    @if (shortcuts.shortcutsModalOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        (click)="shortcuts.shortcutsModalOpen.set(false)"
      >
        <div
          class="animate-popover w-full max-w-md rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] p-5"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h3 class="text-sm font-bold text-[var(--text-primary)]">
              {{ i18n.t().ui.shortcutsTitle }}
            </h3>
            <button
              type="button"
              (click)="shortcuts.shortcutsModalOpen.set(false)"
              class="cursor-pointer rounded-lg p-1.5 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              ✕
            </button>
          </div>

          <ul class="mt-3 space-y-2">
            @for (row of rows(); track row.label) {
              <li class="flex items-center justify-between gap-3 rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-xs font-medium">
                <span class="text-[var(--text-primary)]">{{ row.label }}</span>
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
        </div>
      </div>
    }
  `,
})
export class ShortcutsModalComponent {
  readonly i18n = inject(I18nService);
  readonly shortcuts = inject(KeyboardShortcutsService);

  private readonly pressedKeys = signal<Set<string>>(new Set());

  readonly rows = computed(() => {
    const mod = this.shortcuts.modKeyLabel;
    const t = this.i18n.t().ui;
    return [
      { label: t.shortcutPalette, keys: [mod, 'K'] },
      { label: t.shortcutNavDashboard, keys: [mod, '1'] },
      { label: t.shortcutNavAnalytics, keys: [mod, '2'] },
      { label: t.shortcutNavSettings, keys: [mod, '3'] },
      { label: t.shortcutToggleLeft, keys: [mod, 'B'] },
      { label: t.shortcutToggleRight, keys: [mod, 'I'] },
      { label: t.shortcutNewSection, keys: [mod, '⇧', 'N'] },
      { label: t.shortcutHelp, keys: [mod, '/'] },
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
    return key.length === 1 ? key.toUpperCase() : key;
  }
}
