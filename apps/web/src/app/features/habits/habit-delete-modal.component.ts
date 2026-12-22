import { Component, inject, input, output } from '@angular/core';
import type { HabitDefinition } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { HoldButtonComponent } from '../../shared/ui/hold-button.component';

@Component({
  selector: 'app-habit-delete-modal',
  standalone: true,
  imports: [HoldButtonComponent],
  template: `
    <div
      data-testid="habit-delete-modal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      (click)="cancel.emit()"
    >
      <div
        class="animate-popover w-full max-w-lg space-y-4 rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] p-5"
        (click)="$event.stopPropagation()"
      >
        <div class="space-y-1.5">
          <div class="font-mono text-[11px] font-semibold text-[var(--accent-color)]">{{ habit().name }}</div>
          <h3 class="text-sm font-bold text-[var(--text-primary)]">
            {{ i18n.t().habits.deleteTitle }}
          </h3>
          <p class="text-xs leading-relaxed text-[var(--text-muted)]">
            {{ i18n.t().habits.deleteBody }}
          </p>
        </div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer whitespace-nowrap rounded-xl border-[1.5px] border-[var(--border-subtle)] px-3 py-2 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().habits.cancel }}
          </button>
          <button
            type="button"
            data-testid="habit-confirm-archive"
            (click)="archive.emit()"
            class="cursor-pointer whitespace-nowrap rounded-xl bg-[var(--surface-aux)] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)] hover:opacity-90"
          >
            {{ i18n.t().habits.archiveAction }}
          </button>
          <app-hold-button
            testId="habit-confirm-delete"
            [label]="i18n.t().habits.deleteForeverAction"
            [holdingLabel]="i18n.t().habits.deleteForeverAction"
            (confirmed)="deleteForever.emit()"
          />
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
