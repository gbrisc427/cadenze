import { Component, inject, input, output } from '@angular/core';
import type { GoalDefinition } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDeleteModalComponent } from '../../shared/ui/confirm-delete-modal.component';

@Component({
  selector: 'app-goal-delete-modal',
  standalone: true,
  imports: [ConfirmDeleteModalComponent],
  template: `
    <app-confirm-delete-modal
      testId="goal-delete-modal"
      [title]="i18n.t().goals.deleteConfirm"
      [entityName]="goal().title"
      [cancelLabel]="i18n.t().goals.cancel"
      [deleteLabel]="i18n.t().habits.deleteForeverAction"
      (cancel)="cancel.emit()"
      (confirmDelete)="confirmDelete.emit()"
    />
  `,
})
export class GoalDeleteModalComponent {
  readonly i18n = inject(I18nService);
  readonly goal = input.required<GoalDefinition>();

  readonly cancel = output<void>();
  readonly confirmDelete = output<void>();
}
