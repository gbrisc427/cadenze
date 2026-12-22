import { Component, inject, input, output } from '@angular/core';
import type { GoalDefinition } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { HoldButtonComponent } from '../../shared/ui/hold-button.component';

@Component({
  selector: 'app-goal-delete-modal',
  standalone: true,
  imports: [HoldButtonComponent],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      (click)="cancel.emit()"
    >
      <div
        class="animate-popover w-full max-w-md space-y-4 rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] p-5"
        (click)="$event.stopPropagation()"
      >
        <div class="space-y-1.5">
          <div class="font-mono text-[11px] font-semibold text-[var(--accent-color)]">{{ goal().title }}</div>
          <h3 class="text-sm font-bold text-[var(--text-primary)]">
            {{ i18n.t().goals.deleteConfirm }}
          </h3>
        </div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer whitespace-nowrap rounded-xl border-[1.5px] border-[var(--border-subtle)] px-3 py-2 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().goals.cancel }}
          </button>
          <app-hold-button
            testId="goal-confirm-delete"
            [label]="i18n.t().habits.deleteForeverAction"
            [holdingLabel]="i18n.t().habits.deleteForeverAction"
            (confirmed)="deleteForever.emit()"
          />
        </div>
      </div>
    </div>
  `,
})
export class GoalDeleteModalComponent {
  readonly i18n = inject(I18nService);
  readonly goal = input.required<GoalDefinition>();
  readonly deleteForever = output<void>();
  readonly cancel = output<void>();
}
