import { Component, computed, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type {
  StateAnalyticsSeries,
  StateChartRange,
  StateDayItem,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { RollingNumberComponent } from '../../shared/ui/rolling-number.component';
import { WakeSliderComponent } from '../../shared/ui/wake-slider.component';
import { StateEvolutionChartComponent } from '../analytics/state-evolution-chart.component';
import {
  computeStatePeriodStats,
  filterStatePointsForPeriod,
} from './states-chart.helper';

@Component({
  selector: 'app-state-card',
  standalone: true,
  imports: [
    FormsModule,
    LineIconComponent,
    RollingNumberComponent,
    StateEvolutionChartComponent,
    WakeSliderComponent,
  ],
  host: { '[class]': 'compactWidget() ? "block h-full min-h-0" : "block"' },
  template: `
    <article
      [class]="compactWidget()
        ? '@container group flex h-full min-h-0 flex-col justify-between overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 transition-all duration-[180ms] hover:border-[var(--border-strong)]'
        : '@container group rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 transition-all duration-[180ms] hover:border-[var(--border-strong)] @[280px]:p-4 @[380px]:p-5'"
      [class.omitted-pattern]="isOmitted()"
      [class.opacity-85]="dragging()"
      [class.scale-[0.99]]="dragging()"
      [class.shadow-xl]="dragging()"
      [class.ring-2]="dragging()"
      [class.ring-[var(--accent-color)]]="dragging()"
    >
      <div
        [class]="compactWidget()
          ? (showChart()
              ? 'grid h-full min-h-0 flex-1 grid-cols-1 gap-2.5 @[420px]:grid-cols-12 @[420px]:items-stretch @[420px]:gap-3'
              : 'grid h-full min-h-0 flex-1 grid-cols-1 gap-2.5')
          : (showChart()
              ? 'grid grid-cols-1 gap-4 @[420px]:grid-cols-12 @[420px]:items-stretch @[420px]:gap-6'
              : 'grid grid-cols-1 gap-4')"
      >
        <!-- Left column: name, daily input, avg/min/max KPIs -->
        <div
          [class]="compactWidget()
            ? (showChart()
                ? 'flex min-h-0 flex-col justify-between gap-2 @[420px]:col-span-5'
                : 'flex min-h-0 flex-col justify-between gap-2')
            : (showChart()
                ? 'flex flex-col justify-between gap-4 @[420px]:col-span-5'
                : 'flex flex-col justify-between gap-4')"
        >
          <!-- Name + actions + value badge -->
          <div class="flex items-start justify-between gap-3">
            <div class="flex min-w-0 items-center gap-2">
              <span
                class="cursor-grab text-[var(--text-muted)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 active:cursor-grabbing"
                [title]="i18n.t().habits.dragToReorder"
              >
                <app-line-icon name="drag" [size]="12" />
              </span>
              <div class="min-w-0">
                <h2
                  class="truncate font-bold text-[var(--text-primary)]"
                  [class.text-sm]="compactWidget()"
                  [class.text-base]="!compactWidget()"
                >
                  {{ item().state.name }}
                </h2>
                <p class="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {{ item().state.minScale }}–{{ item().state.maxScale }}
                  @if (item().state.unit) {
                    <span> {{ item().state.unit }}</span>
                  }
                </p>
              </div>

              @if (showActions()) {
                <div class="pointer-events-none flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
                  <button
                    type="button"
                    (click)="edit.emit()"
                    [title]="i18n.t().states.editState"
                    class="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <app-line-icon name="edit" [size]="13" />
                  </button>
                  <button
                    type="button"
                    data-testid="state-remove-btn"
                    (click)="remove.emit()"
                    [title]="i18n.t().states.archiveAction"
                    class="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <app-line-icon name="trash" [size]="13" />
                  </button>
                </div>
              }
            </div>

            @if (isOmitted()) {
              <span
                data-testid="state-omitted-badge"
                class="shrink-0 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[10px] font-semibold text-[var(--text-muted)]"
              >
                {{ i18n.t().states.omittedBadge }}
              </span>
            } @else {
              <span class="inline-flex shrink-0 items-baseline font-mono text-lg font-bold text-[var(--accent-color)]">
                <app-rolling-number [value]="currentValue()" [decimals]="decimalPlaces()" />@if (item().state.unit) {<span class="ml-0.5 text-xs font-normal text-[var(--text-muted)]">{{ item().state.unit }}</span>}
              </span>
            }
          </div>

          <!-- Daily input controls (slider + numeric + omit null) -->
          <div class="flex items-center gap-2.5">
            <app-wake-slider
              class="min-w-0 flex-1"
              [min]="item().state.minScale"
              [max]="item().state.maxScale"
              [step]="step()"
              [value]="currentValue()"
              [decimalPlaces]="decimalPlaces()"
              (valueChange)="onNumericChange($event)"
            />

            <input
              type="number"
              data-testid="state-value-input"
              [min]="item().state.minScale"
              [max]="item().state.maxScale"
              [step]="step()"
              [ngModel]="isOmitted() ? '' : formatValue(currentValue())"
              (ngModelChange)="onNumericChange($event)"
              placeholder="—"
              class="w-16 shrink-0 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-center font-mono text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />

            <button
              type="button"
              data-testid="state-omit-btn"
              (click)="changeValue.emit(null)"
              [title]="i18n.t().states.omitAction + ' (null)'"
              [class.text-[var(--accent-color)]]="isOmitted()"
              [class.border-[var(--accent-color)]]="isOmitted()"
              class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] font-mono text-xs font-bold text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
            >
              ∅
            </button>
          </div>

          <!-- 3 KPIs: Media, Mínimo, Máximo -->
          <div class="grid grid-cols-3" [class]="compactWidget() ? 'gap-1.5' : 'gap-2.5'">
            <div
              class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)]"
              [class]="compactWidget() ? 'px-2 py-1.5' : 'px-3 py-2.5'"
            >
              <p
                class="font-bold uppercase tracking-wider text-[var(--text-muted)]"
                [class]="compactWidget() ? 'text-[9px]' : 'text-[10px]'"
              >
                {{ i18n.t().states.avgLabel }}
              </p>
              <p
                class="font-mono font-bold text-[var(--accent-color)]"
                [class]="compactWidget() ? 'mt-0.5 text-sm' : 'mt-1 text-base'"
              >
                <app-rolling-number [value]="periodStats().average" [decimals]="avgDecimals()" />
              </p>
            </div>
            <div
              class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)]"
              [class]="compactWidget() ? 'px-2 py-1.5' : 'px-3 py-2.5'"
            >
              <p
                class="font-bold uppercase tracking-wider text-[var(--text-muted)]"
                [class]="compactWidget() ? 'text-[9px]' : 'text-[10px]'"
              >
                {{ i18n.t().states.minLabel }}
              </p>
              <p
                class="font-mono font-bold text-[var(--text-primary)]"
                [class]="compactWidget() ? 'mt-0.5 text-sm' : 'mt-1 text-base'"
              >
                <app-rolling-number [value]="periodStats().min" [decimals]="decimalPlaces()" />
              </p>
            </div>
            <div
              class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)]"
              [class]="compactWidget() ? 'px-2 py-1.5' : 'px-3 py-2.5'"
            >
              <p
                class="font-bold uppercase tracking-wider text-[var(--text-muted)]"
                [class]="compactWidget() ? 'text-[9px]' : 'text-[10px]'"
              >
                {{ i18n.t().states.maxLabel }}
              </p>
              <p
                class="font-mono font-bold text-[var(--text-primary)]"
                [class]="compactWidget() ? 'mt-0.5 text-sm' : 'mt-1 text-base'"
              >
                <app-rolling-number [value]="periodStats().max" [decimals]="decimalPlaces()" />
              </p>
            </div>
          </div>
        </div>

        <!-- Right column: line chart for active period -->
        @if (showChart()) {
          <div
            [class]="compactWidget()
              ? 'hidden min-h-0 flex-1 flex-col justify-center overflow-hidden rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2 @[420px]:col-span-7 @[420px]:flex'
              : 'flex min-h-[190px] flex-col justify-center rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 @[380px]:p-4 @[420px]:col-span-7'"
          >
            @if (periodPoints().length === 0) {
              <p class="py-10 text-center text-xs text-[var(--text-muted)]">
                {{ i18n.t().analytics.noStatePoints }}
              </p>
            } @else {
              <app-state-evolution-chart
                [points]="periodPoints()"
                [minScale]="item().state.minScale"
                [maxScale]="item().state.maxScale"
                [unit]="item().state.unit ?? ''"
                [average]="periodStats().average"
                [selectedDate]="selectedDate()"
                [fitContainer]="fitChart()"
                (selectDate)="selectDate.emit($event)"
              />
            }
          </div>
        }
      </div>
    </article>
  `,
})
export class StateCardComponent {
  readonly i18n = inject(I18nService);

  readonly item = input.required<StateDayItem>();
  readonly series = input<StateAnalyticsSeries | null>(null);
  readonly chartRange = input<StateChartRange>('MONTH');
  readonly selectedDate = input.required<string>();
  readonly todayDate = input.required<string>();
  readonly dragging = input<boolean>(false);
  readonly showActions = input<boolean>(true);
  readonly compactWidget = input<boolean>(false);
  readonly showChart = input<boolean>(true);
  readonly fitChart = input<boolean>(false);

  readonly changeValue = output<number | null>();
  readonly selectDate = output<string>();
  readonly edit = output<void>();
  readonly remove = output<void>();

  readonly decimalPlaces = computed(() =>
    Math.max(0, Math.min(4, this.item().state.decimalPlaces ?? 0)),
  );
  readonly avgDecimals = computed(() => Math.max(1, this.decimalPlaces()));
  readonly step = computed(() => 1 / 10 ** this.decimalPlaces());

  readonly isOmitted = computed(
    () => this.item().entry === null || this.item().entry?.value === null,
  );
  readonly currentValue = computed(() => this.item().entry?.value ?? null);

  readonly periodPoints = computed(() => {
    const s = this.series();
    if (!s) return [];
    return filterStatePointsForPeriod(
      s.points,
      this.chartRange(),
      this.selectedDate(),
      this.todayDate(),
    );
  });

  readonly periodStats = computed(() =>
    computeStatePeriodStats(this.periodPoints(), this.decimalPlaces()),
  );

  formatValue(value: number | null): string {
    if (value === null) return '—';
    const factor = 10 ** this.decimalPlaces();
    return String(Math.round(value * factor) / factor);
  }

  formatAverage(value: number | null): string {
    if (value === null) return '—';
    const factor = 10 ** Math.max(1, this.decimalPlaces());
    return String(Math.round(value * factor) / factor);
  }

  onNumericChange(raw: number | string | null): void {
    if (raw === '' || raw === null || raw === undefined) {
      this.changeValue.emit(null);
      return;
    }
    const parsed = Number(String(raw).replace(',', '.'));
    if (Number.isNaN(parsed)) return;

    const factor = 10 ** this.decimalPlaces();
    this.changeValue.emit(Math.round(parsed * factor) / factor);
  }
}
