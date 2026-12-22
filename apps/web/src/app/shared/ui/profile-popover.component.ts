import { Component, computed, inject, input, output } from '@angular/core';
import { PRESET_ACCENT_COLORS, type Language } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';

@Component({
  selector: 'app-profile-popover',
  standalone: true,
  template: `
    <div class="fixed inset-0 z-40" (click)="close.emit()"></div>
    <div
      class="animate-popover fixed bottom-3 left-16 z-50 w-64 rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] p-4"
      (click)="$event.stopPropagation()"
    >
      <div class="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-aux)] font-mono text-sm font-bold uppercase text-[var(--text-primary)]"
        >
          {{ username().slice(0, 1) || 'C' }}
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-[var(--text-primary)]">
            {{ username() }}
          </p>
          @if (vaultName()) {
            <p class="truncate font-mono text-[11px] text-[var(--text-muted)]" [title]="vaultPath() ?? ''">
              {{ vaultName() }}
            </p>
          }
        </div>
        <span
          class="h-2.5 w-2.5 shrink-0 rounded-full"
          [style.background-color]="connected() ? 'var(--accent-color)' : 'rgba(238,227,225,0.28)'"
          [title]="connected() ? i18n.t().ui.profileConnected : i18n.t().ui.profileOffline"
        ></span>
      </div>

      <div class="mt-3.5 flex items-center gap-2">
        @for (color of accentPresets; track color) {
          <button
            type="button"
            (click)="selectAccent.emit(color)"
            [attr.aria-label]="color"
            [style.background-color]="color"
            [class.ring-2]="accentColor().toLowerCase() === color.toLowerCase()"
            class="h-6 w-6 cursor-pointer rounded-full ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-card)] transition-transform duration-[160ms] hover:scale-110"
          ></button>
        }
      </div>

      <div class="mt-3.5 grid grid-cols-2 gap-1.5 rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-1.5">
        <button
          type="button"
          (click)="selectLanguage.emit('es')"
          [class.bg-[var(--bg-elevated)]]="language() === 'es'"
          [class.text-[var(--text-primary)]]="language() === 'es'"
          class="cursor-pointer rounded-lg px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
        >
          ES
        </button>
        <button
          type="button"
          (click)="selectLanguage.emit('en')"
          [class.bg-[var(--bg-elevated)]]="language() === 'en'"
          [class.text-[var(--text-primary)]]="language() === 'en'"
          class="cursor-pointer rounded-lg px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
        >
          EN
        </button>
      </div>

      <div class="mt-3.5 space-y-1 border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          (click)="openSettings.emit()"
          class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
        >
          <span>{{ i18n.t().ui.profileOpenSettings }}</span>
          <span class="kbd-key">{{ shortcuts.modKeyLabel }}3</span>
        </button>
        <button
          type="button"
          (click)="openShortcuts.emit()"
          class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <span>{{ i18n.t().ui.profileShortcuts }}</span>
          <span class="kbd-key">{{ shortcuts.modKeyLabel }}/</span>
        </button>
      </div>
    </div>
  `,
})
export class ProfilePopoverComponent {
  readonly i18n = inject(I18nService);
  readonly shortcuts = inject(KeyboardShortcutsService);

  readonly username = input<string>('CADENZE');
  readonly vaultPath = input<string | null>(null);
  readonly accentColor = input<string>('#78A6C2');
  readonly language = input<Language>('es');
  readonly connected = input<boolean>(true);

  readonly selectAccent = output<string>();
  readonly selectLanguage = output<Language>();
  readonly openSettings = output<void>();
  readonly openShortcuts = output<void>();
  readonly close = output<void>();

  readonly accentPresets = PRESET_ACCENT_COLORS;

  readonly vaultName = computed(() => {
    const raw = this.vaultPath();
    if (!raw) return '';
    const parts = raw.split(/[\\/]/).filter(Boolean);
    return parts[parts.length - 1] ?? raw;
  });
}
