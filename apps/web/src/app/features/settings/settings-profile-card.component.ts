import { Component, inject, input, output } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { FloatingInputComponent } from '../../shared/ui/floating-input.component';
import { UserAvatarComponent } from '../../shared/ui/user-avatar.component';

@Component({
  selector: 'app-settings-profile-card',
  standalone: true,
  imports: [FloatingInputComponent, UserAvatarComponent],
  template: `
    <article class="bento-card flex flex-col justify-between gap-5 p-5">
      <div class="space-y-4">
        <div class="flex items-center gap-3">
          <app-user-avatar [username]="usernameDraft() || 'C'" size="lg" />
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
            [value]="usernameDraft()"
            (valueChange)="usernameDraftChange.emit($event)"
          />
          <button
            type="button"
            (click)="saveUsername.emit()"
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
              (click)="chooseRelocate.emit()"
              class="glass-control cursor-pointer rounded-lg px-3 py-1 text-[11px] font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
            >
              {{ i18n.t().settings.relocateBtn }}
            </button>
          }
        </div>

        <p class="glass-well break-all rounded-xl px-3.5 py-2 font-mono text-[11px] text-[var(--text-muted)]">
          {{ vaultPath() }}
        </p>

        @if (pendingRelocatePath()) {
          <div class="space-y-2 rounded-xl border-[1.5px] border-[var(--accent-color)] bg-[var(--bg-primary)] p-3">
            <p class="break-all font-mono text-xs text-[var(--accent-color)]">
              {{ pendingRelocatePath() }}
            </p>
            <div class="flex gap-2">
              <button
                type="button"
                (click)="confirmRelocate.emit()"
                style="background-color: var(--accent-color); color: var(--bg-primary)"
                class="cursor-pointer rounded-lg px-3 py-1 text-xs font-bold"
              >
                {{ i18n.t().settings.confirmBtn }}
              </button>
              <button
                type="button"
                (click)="cancelRelocate.emit()"
                class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)]"
              >
                {{ i18n.t().settings.cancelBtn }}
              </button>
            </div>
          </div>
        }
      </div>
    </article>
  `,
})
export class SettingsProfileCardComponent {
  readonly i18n = inject(I18nService);

  readonly usernameDraft = input.required<string>();
  readonly vaultShortName = input.required<string>();
  readonly vaultPath = input<string | null>(null);
  readonly pendingRelocatePath = input<string | null>(null);

  readonly usernameDraftChange = output<string>();
  readonly saveUsername = output<void>();
  readonly chooseRelocate = output<void>();
  readonly confirmRelocate = output<void>();
  readonly cancelRelocate = output<void>();
}
