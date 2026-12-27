import { Component, inject, input, output } from '@angular/core';
import type { HabitDefinition } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDeleteModalComponent } from '../../shared/ui/confirm-delete-modal.component';

@Component({
  selector: 'app-habit-delete-modal',
  standalone: true,
  imports: [ConfirmDeleteModalComponent],
  template: `
    <app-confirm-delete-modal
      testId="habit-delete-modal"
      [title]="i18n.t().habits.deleteTitle"
      [body]="i18n.t().habits.deleteBody"
      [entityName]="habit().name"
      [cancelLabel]="i18n.t().habits.cancel"
      [archiveLabel]="i18n.t().habits.archiveAction"
      [deleteLabel]="i18n.t().habits.deleteForeverAction"
      (cancel)="cancel.emit()"
      (archive)="archive.emit()"
      (confirmDelete)="confirmDelete.emit()"
    />
  `,
})
export class HabitDeleteModalComponent {
  readonly i18n = inject(I18nService);
  readonly habit = input.required<HabitDefinition>();

  readonly cancel = output<void>();
  readonly archive = output<void>();
  readonly confirmDelete = output<void>();
}
