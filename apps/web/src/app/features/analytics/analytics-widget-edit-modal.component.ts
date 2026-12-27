import { Component, ViewChild, input, output } from '@angular/core';
import type {
  AnalyticsWidgetConfig,
  GoalWithProgress,
  HabitAnalyticsSummary,
  StateAnalyticsSeries,
} from '@cadenze/shared';
import { ModalDialogComponent } from '../../shared/ui/modal-dialog.component';
import { AnalyticsWidgetEditFormComponent } from './analytics-widget-edit-form.component';

/**
 * Modal de edición para widgets KPI y tamaños compactos (1×1 y 2×1).
 * Al cerrar (backdrop, botón cerrar o Escape) guarda automáticamente los cambios.
 */
@Component({
  selector: 'app-analytics-widget-edit-modal',
  standalone: true,
  imports: [ModalDialogComponent, AnalyticsWidgetEditFormComponent],
  template: `
    <app-modal-dialog
      testId="widget-edit-modal"
      maxWidthClass="max-w-md max-h-[85vh] flex flex-col overflow-hidden"
      (backdropClick)="commitAndClose()"
    >
      <app-analytics-widget-edit-form
        mode="modal"
        [active]="true"
        [widget]="widget()"
        [habits]="habits()"
        [states]="states()"
        [goals]="goals()"
        (commitClose)="commitClose.emit($event)"
        (deleteWidget)="deleteWidget.emit($event)"
      />
    </app-modal-dialog>
  `,
})
export class AnalyticsWidgetEditModalComponent {
  @ViewChild(AnalyticsWidgetEditFormComponent) private editForm?: AnalyticsWidgetEditFormComponent;

  readonly widget = input.required<AnalyticsWidgetConfig>();
  readonly habits = input<ReadonlyArray<HabitAnalyticsSummary>>([]);
  readonly states = input<ReadonlyArray<StateAnalyticsSeries>>([]);
  readonly goals = input<ReadonlyArray<GoalWithProgress>>([]);

  readonly commitClose = output<AnalyticsWidgetConfig>();
  readonly deleteWidget = output<string>();

  commitAndClose(): void {
    this.editForm?.commitAndClose();
  }
}
