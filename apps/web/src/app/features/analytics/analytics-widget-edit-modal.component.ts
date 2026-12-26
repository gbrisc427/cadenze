import { Component, ViewChild, input, output } from '@angular/core';
import type {
  AnalyticsWidgetConfig,
  GoalWithProgress,
  HabitAnalyticsSummary,
  StateAnalyticsSeries,
} from '@cadenze/shared';
import { AnalyticsWidgetEditFormComponent } from './analytics-widget-edit-form.component';

/**
 * Modal de edición para widgets KPI y tamaños compactos (1×1 y 2×1).
 * Al cerrar (backdrop, botón cerrar o Escape) guarda automáticamente los cambios.
 */
@Component({
  selector: 'app-analytics-widget-edit-modal',
  standalone: true,
  imports: [AnalyticsWidgetEditFormComponent],
  template: `
    <div
      data-testid="widget-edit-modal"
      class="glass-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      (click)="commitAndClose()"
    >
      <div
        role="dialog"
        aria-modal="true"
        class="glass-modal animate-popover flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border-[var(--accent-color)] p-5"
        (click)="$event.stopPropagation()"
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
      </div>
    </div>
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
