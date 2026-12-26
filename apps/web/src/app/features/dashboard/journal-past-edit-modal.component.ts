import { Component, inject, input, output } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-journal-past-edit-modal',
  standalone: true,
  template: `
    <div
      data-testid="past-edit-modal"
      class="glass-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      (click)="cancel.emit()"
    >
      <div
        class="glass-modal animate-popover w-full max-w-md space-y-4 rounded-2xl p-6"
        (click)="$event.stopPropagation()"
      >
        <div class="space-y-1.5">
          <div class="font-mono text-[11px] uppercase tracking-wider text-amber-300/90">
            {{ date() }} · {{ i18n.t().journal.readOnlyBadge }}
          </div>
          <h3 class="text-base font-semibold text-[var(--text-primary)]">
            {{ i18n.t().journal.pastModalTitle }}
          </h3>
          <p class="text-xs leading-relaxed text-[var(--text-muted)]">
            {{ i18n.t().journal.pastModalBody }}
          </p>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            data-testid="past-edit-cancel"
            (click)="cancel.emit()"
            class="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().journal.pastModalCancel }}
          </button>
          <button
            type="button"
            data-testid="past-edit-confirm"
            (click)="confirm.emit()"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold hover:opacity-90"
          >
            {{ i18n.t().journal.pastModalConfirm }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class JournalPastEditModalComponent {
  readonly i18n = inject(I18nService);
  readonly date = input.required<string>();
  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
