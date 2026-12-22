import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import type {
  AnalyticsTimeRange,
  AnalyticsWidgetChartType,
  AnalyticsWidgetConfig,
  AnalyticsWidgetEntityType,
  HabitAnalyticsSummary,
  StateAnalyticsSeries,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { HoldButtonComponent } from '../../shared/ui/hold-button.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';

@Component({
  selector: 'app-analytics-widget-modal',
  standalone: true,
  imports: [HoldButtonComponent, LineIconComponent],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      (click)="cancel.emit()"
    >
      <div
        class="animate-popover flex max-h-[90vh] w-full max-w-md flex-col rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)]"
        (click)="$event.stopPropagation()"
      >
        <div class="flex shrink-0 items-center justify-between border-b-[1.5px] border-[var(--border-subtle)] px-5 py-3.5">
          <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
            {{ initialWidget() ? i18n.t().analytics.editWidget : i18n.t().analytics.addWidget }}
          </h3>
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="close" [size]="16" />
          </button>
        </div>

        <form novalidate (submit)="onSubmit($event)" class="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          <label class="block space-y-1">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {{ i18n.t().analytics.widgetTitleLabel }}
            </span>
            <input
              type="text"
              [value]="title()"
              (input)="title.set($any($event.target).value)"
              class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>

          <label class="block space-y-1">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {{ i18n.t().analytics.widgetDescLabel }}
            </span>
            <input
              type="text"
              [value]="description()"
              (input)="description.set($any($event.target).value)"
              class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>

          <div class="grid grid-cols-2 gap-3">
            <label class="block space-y-1">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().analytics.widgetChartLabel }}
              </span>
              <select
                [value]="chartType()"
                (change)="onChartTypeChange($any($event.target).value)"
                class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="rings">{{ i18n.t().analytics.chartRings }}</option>
                <option value="bar">{{ i18n.t().analytics.chartBar }}</option>
                <option value="area">{{ i18n.t().analytics.chartArea }}</option>
                <option value="heatmap">{{ i18n.t().analytics.chartHeatmap }}</option>
                <option value="stacked-bar">{{ i18n.t().analytics.chartStacked }}</option>
                <option value="kpi">{{ i18n.t().analytics.chartKpi }}</option>
              </select>
            </label>

            <label class="block space-y-1">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().analytics.widgetRangeLabel }}
              </span>
              <select
                [value]="timeRange()"
                (change)="timeRange.set($any($event.target).value)"
                class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="1d">{{ i18n.t().analytics.range1d }}</option>
                <option value="7d">{{ i18n.t().analytics.range7d }}</option>
                <option value="30d">{{ i18n.t().analytics.range30d }}</option>
                <option value="90d">{{ i18n.t().analytics.range90d }}</option>
                <option value="180d">{{ i18n.t().analytics.range180d }}</option>
                <option value="365d">{{ i18n.t().analytics.range365d }}</option>
                <option value="all">{{ i18n.t().analytics.rangeAll }}</option>
              </select>
            </label>
          </div>

          @if (chartType() === 'heatmap' || chartType() === 'bar' || chartType() === 'kpi') {
            <label class="block space-y-1">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().habits.title }}
              </span>
              <select
                [value]="entityId()"
                (change)="entityId.set($any($event.target).value)"
                class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="">{{ i18n.t().analytics.rangeAll }}</option>
                @for (h of habits(); track h.habit.id) {
                  <option [value]="h.habit.id">{{ h.habit.name }}</option>
                }
              </select>
            </label>
          }

          @if (chartType() === 'area') {
            <label class="block space-y-1">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().states.title }}
              </span>
              <select
                [value]="entityId()"
                (change)="entityId.set($any($event.target).value)"
                class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                @for (s of states(); track s.state.id) {
                  <option [value]="s.state.id">{{ s.state.name }}</option>
                }
              </select>
            </label>
          }

          <div class="flex items-center justify-between gap-2 border-t-[1.5px] border-[var(--border-subtle)] pt-3.5">
            <div>
              @if (initialWidget(); as w) {
                <app-hold-button
                  testId="widget-confirm-delete"
                  [label]="i18n.t().analytics.deleteWidget"
                  [holdingLabel]="i18n.t().analytics.deleteWidget"
                  (confirmed)="deleteWidget.emit(w.id)"
                />
              }
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="cancel.emit()"
                class="cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {{ i18n.t().goals.cancel }}
              </button>
              <button
                type="submit"
                style="background-color: var(--accent-color); color: var(--bg-primary)"
                class="cursor-pointer rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider"
              >
                {{ i18n.t().goals.save }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class AnalyticsWidgetModalComponent implements OnInit {
  readonly i18n = inject(I18nService);

  readonly initialWidget = input<AnalyticsWidgetConfig | null>(null);
  readonly habits = input<ReadonlyArray<HabitAnalyticsSummary>>([]);
  readonly states = input<ReadonlyArray<StateAnalyticsSeries>>([]);

  readonly saveWidget = output<AnalyticsWidgetConfig>();
  readonly deleteWidget = output<string>();
  readonly cancel = output<void>();

  readonly title = signal('');
  readonly description = signal('');
  readonly chartType = signal<AnalyticsWidgetChartType>('bar');
  readonly entityType = signal<AnalyticsWidgetEntityType>('habit');
  readonly entityId = signal<string>('');
  readonly colSpan = signal<number>(2);
  readonly rowSpan = signal<number>(1);
  readonly timeRange = signal<AnalyticsTimeRange>('30d');

  ngOnInit(): void {
    const w = this.initialWidget();
    if (w) {
      this.title.set(w.title);
      this.description.set(w.description ?? '');
      this.chartType.set(w.chartType);
      this.entityType.set(w.entityType);
      this.entityId.set(w.entityId ?? '');
      this.colSpan.set(w.colSpan);
      this.rowSpan.set(w.rowSpan);
      this.timeRange.set(w.timeRange);
      return;
    }

    this.title.set('Widget');
    this.entityId.set(this.habits()[0]?.habit.id ?? '');
  }

  onChartTypeChange(next: AnalyticsWidgetChartType): void {
    this.chartType.set(next);
    if (next === 'area') {
      this.entityType.set('state');
      this.entityId.set(this.states()[0]?.state.id ?? '');
    } else if (next === 'stacked-bar') {
      this.entityType.set('goal');
      this.entityId.set('');
    } else if (next === 'rings') {
      this.entityType.set('overview');
      this.entityId.set('');
    } else {
      this.entityType.set('habit');
      this.entityId.set(this.habits()[0]?.habit.id ?? '');
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const existing = this.initialWidget();
    const cleanTitle = this.title().trim() || this.i18n.t().analytics.widgetTitleLabel;
    const cleanDesc = this.description().trim();

    this.saveWidget.emit({
      id: existing?.id ?? crypto.randomUUID(),
      title: cleanTitle,
      ...(cleanDesc ? { description: cleanDesc } : {}),
      chartType: this.chartType(),
      entityType: this.entityType(),
      ...(this.entityId() ? { entityId: this.entityId() } : {}),
      colSpan: this.colSpan(),
      rowSpan: this.rowSpan(),
      timeRange: this.timeRange(),
      order: existing?.order ?? 999,
    });
  }
}
