import { Component, inject, input, output } from '@angular/core';
import type { StateDefinition } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDeleteModalComponent } from '../../shared/ui/confirm-delete-modal.component';

@Component({
  selector: 'app-state-delete-modal',
  standalone: true,
  imports: [ConfirmDeleteModalComponent],
  template: `
    <app-confirm-delete-modal
      testId="state-delete-modal"
      [title]="i18n.t().states.deleteTitle"
      [body]="i18n.t().states.deleteBody"
      [entityName]="state().name"
      [cancelLabel]="i18n.t().states.cancel"
      [archiveLabel]="i18n.t().states.archiveAction"
      [deleteLabel]="i18n.t().states.deleteForeverAction"
      (cancel)="cancel.emit()"
      (archive)="archive.emit()"
      (confirmDelete)="deleteForever.emit()"
    />
  `,
})
export class StateDeleteModalComponent {
  readonly i18n = inject(I18nService);
  readonly state = input.required<StateDefinition>();

  readonly cancel = output<void>();
  readonly archive = output<void>();
  readonly deleteForever = output<void>();
}
