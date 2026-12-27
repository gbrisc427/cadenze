import { Component, input, output } from '@angular/core';
import { ModalDialogComponent } from './modal-dialog.component';

/**
 * Modal genérico de confirmación de borrado (con acción opcional de archivar),
 * reemplazando las 3 implementaciones duplicadas de hábitos, estados y metas.
 */
@Component({
  selector: 'app-confirm-delete-modal',
  standalone: true,
  imports: [ModalDialogComponent],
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
          class="rounded-md px-3 py-1.5 text-[12px] text-[rgba(238,227,225,0.65)] transition hover:text-[var(--text-primary)]"
          (click)="cancel.emit()"
        >
          {{ cancelLabel() }}
        </button>
        @if (archiveLabel()) {
          <button
            type="button"
            class="glass-panel rounded-md px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-color)]"
            (click)="archive.emit()"
          >
            {{ archiveLabel() }}
          </button>
        }
        <button
          type="button"
          class="rounded-md border border-[rgba(224,108,117,0.45)] bg-[rgba(224,108,117,0.14)] px-3 py-1.5 text-[12px] font-medium text-[#e06c75] transition hover:bg-[rgba(224,108,117,0.22)]"
          (click)="confirmDelete.emit()"
        >
          {{ deleteLabel() }}
        </button>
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

  readonly cancel = output<void>();
  readonly archive = output<void>();
  readonly confirmDelete = output<void>();
}
