import { Component, inject, input, output } from '@angular/core';
import type { HabitDefinition } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-habit-delete-modal',
  standalone: true,
  template: `
    <div
      data-testid="habit-delete-modal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      (click)="cancel.emit()"
    >
      <div
        class="w-full max-w-md space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-2xl"
        (click)="$event.stopPropagation()"
      >
        <div class="space-y-1.5">
          <div class="font-mono text-[11px] text-[var(--accent-color)]">{{ habit().name }}</div>
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            {{ i18n.t().habits.deleteTitle }}
          </h3>
          <p class="text-xs leading-relaxed text-[var(--text-muted)]">
            {{ i18n.t().habits.deleteBody }}
          </p>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().habits.cancel }}
          </button>
          <button
            type="button"
            data-testid="habit-confirm-archive"
            (click)="archive.emit()"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold hover:opacity-90"
          >
            {{ i18n.t().habits.archiveAction }}
          </button>
          <button
            type="button"
            data-testid="habit-confirm-delete"
            (click)="deleteForever.emit()"
            class="cursor-pointer rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25"
          >
            {{ i18n.t().habits.deleteForeverAction }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class HabitDeleteModalComponent {
  readonly i18n = inject(I18nService);
  readonly habit = input.required<HabitDefinition>();
  readonly archive = output<void>();
  readonly deleteForever = output<void>();
  readonly cancel = output<void>();
}
