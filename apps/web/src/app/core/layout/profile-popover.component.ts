import { Component, computed, inject, input, output } from '@angular/core';
import { PRESET_ACCENT_COLORS, type Language } from '@cadenze/shared';
import { I18nService } from '../i18n/i18n.service';
import { KeyboardShortcutsService } from '../services/keyboard-shortcuts.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { UserAvatarComponent } from '../../shared/ui/user-avatar.component';

@Component({
  selector: 'app-profile-popover',
  standalone: true,
  imports: [LineIconComponent, UserAvatarComponent],
  template: `
    <div class="fixed inset-0 z-40" (click)="close.emit()"></div>
    <div
      class="glass-popover animate-popover fixed bottom-3 left-16 z-50 w-60 rounded-2xl p-4"
      (click)="$event.stopPropagation()"
    >
      <div class="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-3">
        <app-user-avatar [username]="username()" size="md" />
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

      <div class="mt-3.5 flex items-center justify-between gap-1.5">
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

      <div class="mt-3.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
        <div class="flex items-center gap-1">
          <button
            type="button"
            data-testid="profile-open-settings"
            (click)="openSettings.emit()"
            [title]="i18n.t().ui.profileOpenSettings + ' (' + shortcuts.modKeyLabel + ',)'"
            [attr.aria-label]="i18n.t().ui.profileOpenSettings"
            class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="settings" [size]="17" />
          </button>

          <button
            type="button"
            data-testid="profile-open-shortcuts"
            (click)="openShortcuts.emit()"
            [title]="i18n.t().ui.profileShortcuts + ' (' + shortcuts.modKeyLabel + '/)'"
            [attr.aria-label]="i18n.t().ui.profileShortcuts"
            class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="keyboard" [size]="17" />
          </button>

          <button
            type="button"
            data-testid="profile-open-manual"
            (click)="openManual.emit()"
            [title]="i18n.t().ui.profileManual + ' (' + shortcuts.modKeyLabel + '6)'"
            [attr.aria-label]="i18n.t().ui.profileManual"
            class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="book" [size]="16" />
          </button>

          <button
            type="button"
            data-testid="profile-sound-toggle"
            (click)="toggleSound.emit()"
            [title]="soundEnabled() ? i18n.t().ui.profileSoundOn : i18n.t().ui.profileSoundOff"
            [attr.aria-label]="soundEnabled() ? i18n.t().ui.profileSoundOn : i18n.t().ui.profileSoundOff"
            [class.text-[var(--accent-color)]]="soundEnabled()"
            class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon [name]="soundEnabled() ? 'volume-on' : 'volume-off'" [size]="16" />
          </button>
        </div>

        <button
          type="button"
          data-testid="profile-lang-toggle"
          (click)="selectLanguage.emit(language() === 'es' ? 'en' : 'es')"
          [title]="language() === 'es' ? 'Switch to English' : 'Cambiar a Español'"
          class="glass-control h-8 cursor-pointer rounded-lg px-2.5 font-mono text-[11px] font-bold uppercase text-[var(--text-muted)] hover:text-[var(--accent-color)]"
        >
          {{ language() }}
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
  readonly soundEnabled = input<boolean>(true);

  readonly selectAccent = output<string>();
  readonly selectLanguage = output<Language>();
  readonly openSettings = output<void>();
  readonly openShortcuts = output<void>();
  readonly openManual = output<void>();
  readonly toggleSound = output<void>();
  readonly close = output<void>();

  readonly accentPresets = PRESET_ACCENT_COLORS;

  readonly vaultName = computed(() => {
    const raw = this.vaultPath();
    if (!raw) return '';
    const parts = raw.split(/[\\/]/).filter(Boolean);
    return parts[parts.length - 1] ?? raw;
  });
}
