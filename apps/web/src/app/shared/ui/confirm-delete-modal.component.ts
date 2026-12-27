import { Component, input, output } from '@angular/core';
import { HoldButtonComponent } from './hold-button.component';
import { ModalDialogComponent } from './modal-dialog.component';

/**
 * Modal genérico de confirmación de borrado (con acción opcional de archivar)
 * y botón de pulsación sostenida (`<app-hold-button>`) para prevenir borrados accidentales.
 */
@Component({
  selector: 'app-confirm-delete-modal',
  standalone: true,
  imports: [HoldButtonComponent, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [testId]="testId()"
      maxWidthClass="max-w-md"
      (backdropClick)="cancel.emit()"
    >
      <h3 class="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
        {{ title() }}
      </h3>
      @if (body()) {
        <p class="mt-2 text-[12px] leading-relaxed text-[rgba(238,227,225,0.68)]">
          {{ body() }}
        </p>
      }
      <p class="mt-2 font-mono text-[11px] text-[var(--accent-color)]">{{ entityName() }}</p>

      <div class="mt-5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          class="cursor-pointer rounded-md px-3 py-1.5 text-[12px] text-[rgba(238,227,225,0.65)] transition hover:text-[var(--text-primary)]"
          (click)="cancel.emit()"
        >
          {{ cancelLabel() }}
        </button>
        @if (archiveLabel()) {
          <button
            type="button"
            class="glass-panel cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-color)]"
            (click)="archive.emit()"
          >
            {{ archiveLabel() }}
          </button>
        }
        <app-hold-button
          [label]="deleteLabel()"
          [durationMs]="holdDurationMs()"
          testId="confirm-delete-hold-btn"
          (confirmed)="confirmDelete.emit()"
        />
      </div>
    </app-modal-dialog>
  `,
})
export class ConfirmDeleteModalComponent {
  readonly testId = input<string | null>(null);
  readonly title = input.required<string>();
  readonly entityName = input.required<string>();
  readonly body = input<string | null>(null);
  readonly cancelLabel = input.required<string>();
  readonly deleteLabel = input.required<string>();
  readonly archiveLabel = input<string | null>(null);
  readonly holdDurationMs = input<number>(1100);

  readonly cancel = output<void>();
  readonly archive = output<void>();
  readonly confirmDelete = output<void>();
}
