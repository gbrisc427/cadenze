import { Component, computed, inject, input, output } from '@angular/core';
import type {
  AnalyticsGlobalFilter,
  AnalyticsOverviewResult,
  AnalyticsTimeRange,
  AnalyticsWidgetConfig,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityRingsComponent, type ActivityRingItem } from '../../shared/ui/activity-rings.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { MiniBarChartComponent, type MiniBarItem } from '../../shared/ui/mini-bar-chart.component';
import { StackedBarComponent, type StackedBarSegment } from '../../shared/ui/stacked-bar.component';
import {
  computeStateRangeStats,
  filterHeatmapCellsByRange,
  filterStatePointsByRange,
} from './analytics-range.helper';
import type { ResizeAxis } from './analytics-grid.helper';
import { HabitHeatmapComponent } from './habit-heatmap.component';
import { StateEvolutionChartComponent } from './state-evolution-chart.component';

/**
 * Widget modular del Bento Grid (`kokonutui.com/docs/cards/bento-grid`):
 * posicionable en 2D (permitiendo columnas vacias), redimensionable por arrastre
 * con 18 tamaños permitidos y etiqueta de dimension en la esquina superior derecha.
 */
@Component({
  selector: 'app-analytics-widget-card',
  standalone: true,
  imports: [
    ActivityRingsComponent,
    HabitHeatmapComponent,
    LineIconComponent,
    MiniBarChartComponent,
    StackedBarComponent,
    StateEvolutionChartComponent,
  ],
  host: {
    class: 'flex min-h-0 flex-col',
    '[style.grid-column]': 'colStart() + " / span " + colSpan()',
    '[style.grid-row]': 'rowStart() + " / span " + rowSpan()',
  },
  template: `
    <article
      [style.border-color]="isInteracting() ? 'var(--accent-color)' : null"
      [class.select-none]="isInteracting()"
      [class.z-20]="isInteracting()"
      class="bento-card group relative flex h-full flex-col justify-between overflow-hidden p-3.5"
    >
      <!-- Etiqueta de dimension en la esquina superior derecha -->
      <span
        data-testid="widget-size-badge"
        class="pointer-events-none absolute right-2 top-2 z-20 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold transition-opacity duration-150"
        [style.background-color]="isInteracting() ? 'var(--accent-color)' : 'var(--bg-primary)'"
        [style.color]="isInteracting() ? 'var(--bg-primary)' : 'var(--text-muted)'"
        [class.opacity-100]="isInteracting()"
        [class.opacity-0]="!isInteracting()"
        [class.group-hover:opacity-100]="!isInteracting()"
      >
        {{ colSpan() }} × {{ rowSpan() }}
      </span>

      <header
        (pointerdown)="onHeaderPointerDown($event)"
        class="flex cursor-grab items-start justify-between gap-2 active:cursor-grabbing"
      >
        <div class="min-w-0 flex-1 pr-10">
          <div class="flex items-center gap-1.5">
            <span class="text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100">
              <app-line-icon name="drag" [size]="12" />
            </span>
            <h3 class="truncate text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {{ widget().title }}
            </h3>
            @if (isMediumOrLarge()) {
              <span class="shrink-0 rounded-md bg-[var(--bg-primary)] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--accent-color)]">
                {{ effectiveRangeLabel() }}
              </span>
            }
          </div>

          @if (isLarge() && widget().description) {
            <p class="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
              {{ widget().description }}
            </p>
          }
        </div>

        <div class="mt-4 flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          @if (globalFilter() === 'custom') {
            <select
              [value]="widget().timeRange"
              (change)="rangeChange.emit({ id: widget().id, timeRange: $any($event.target).value })"
              class="rounded-md border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            >
              <option value="1d">1d</option>
              <option value="7d">7d</option>
              <option value="30d">30d</option>
              <option value="90d">90d</option>
              <option value="180d">6m</option>
              <option value="365d">1y</option>
              <option value="all">ALL</option>
            </select>
          }
          <button
            type="button"
            (click)="edit.emit(widget())"
            [title]="i18n.t().analytics.editWidget"
            class="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="edit" [size]="12" />
          </button>
        </div>
      </header>

      <div class="mt-2 min-h-0 flex-1 overflow-hidden">
        @switch (widget().chartType) {
          @case ('rings') {
            <app-activity-rings [rings]="overviewRings()" [size]="isLarge() ? 132 : 96" />
          }
          @case ('stacked-bar') {
            <div class="flex h-full flex-col justify-between gap-3">
              <div class="flex items-baseline justify-between">
                <span class="font-mono text-2xl font-bold text-[var(--accent-color)]">
                  {{ overview()?.goalsSummary?.averageActiveProgress ?? 0 }}%
                </span>
                <span class="font-mono text-xs text-[var(--text-muted)]">
                  {{ overview()?.goalsSummary?.active ?? 0 }} / {{ overview()?.goalsSummary?.total ?? 0 }}
                </span>
              </div>
              <app-stacked-bar [segments]="goalSegments()" />
            </div>
          }
          @case ('bar') {
            <div class="flex h-full flex-col justify-between gap-2">
              @if (isMediumOrLarge()) {
                <div class="flex items-baseline justify-between font-mono">
                  <span class="text-2xl font-bold text-[var(--text-primary)]">{{ totalCompletedInRange() }}</span>
                  <span class="text-[11px] font-semibold text-[var(--accent-color)]">{{ bestStreak() }}d</span>
                </div>
              }
              <app-mini-bar-chart [items]="activityBars()" [height]="isLarge() ? 110 : 64" />
            </div>
          }
          @case ('heatmap') {
            @if (selectedHabit(); as h) {
              <div class="space-y-2">
                @if (isLarge()) {
                  <div class="flex items-center gap-4 font-mono text-xs text-[var(--text-muted)]">
                    <span>{{ h.habit.name }}</span>
                    <span class="text-[var(--accent-color)]">{{ h.currentStreak }}d</span>
                    <span>{{ h.consistencyRate }}%</span>
                  </div>
                }
                <app-habit-heatmap
                  [cells]="effectiveRange() === '30d' || effectiveRange() === '7d' || effectiveRange() === '1d' ? h.monthlyHeatmap : h.annualHeatmap"
                  [mode]="effectiveRange() === '30d' || effectiveRange() === '7d' || effectiveRange() === '1d' ? 'month' : 'year'"
                />
              </div>
            } @else {
              <p class="py-6 text-center text-xs text-[var(--text-muted)]">{{ i18n.t().analytics.noHabits }}</p>
            }
          }
          @case ('area') {
            @if (selectedState(); as s) {
              <div class="space-y-2">
                @if (isLarge()) {
                  <div class="flex items-center gap-4 font-mono text-xs text-[var(--text-muted)]">
                    <span class="font-semibold text-[var(--text-primary)]">{{ s.state.name }}</span>
                    <span>Avg <strong class="text-[var(--accent-color)]">{{ filteredStateStats().average ?? '—' }}</strong></span>
                    <span>Min {{ filteredStateStats().min ?? '—' }}</span>
                    <span>Max {{ filteredStateStats().max ?? '—' }}</span>
                  </div>
                }
                @if (filteredStatePoints().length === 0) {
                  <p class="py-6 text-center text-xs text-[var(--text-muted)]">{{ i18n.t().analytics.noStatePoints }}</p>
                } @else {
                  <app-state-evolution-chart
                    [points]="filteredStatePoints()"
                    [minScale]="s.state.minScale"
                    [maxScale]="s.state.maxScale"
                    [unit]="s.state.unit ?? ''"
                    [average]="filteredStateStats().average"
                  />
                }
              </div>
            } @else {
              <p class="py-6 text-center text-xs text-[var(--text-muted)]">{{ i18n.t().analytics.noStates }}</p>
            }
          }
          @case ('kpi') {
            <div class="flex h-full flex-col justify-end gap-1">
              <p class="font-mono text-4xl font-bold text-[var(--accent-color)]">
                {{ totalCompletedInRange() }}
              </p>
              <p class="font-mono text-[11px] text-[var(--text-muted)]">
                {{ bestStreak() }}d · {{ avgConsistency() }}%
              </p>
            </div>
          }
        }
      </div>

      <!-- Resize handles: right edge (E), bottom edge (S), bottom-right corner (SE) -->
      <div
        role="separator"
        aria-orientation="vertical"
        data-testid="widget-resize-e"
        (pointerdown)="emitResize($event, 'e')"
        class="group/e absolute bottom-3 right-0 top-3 z-10 flex w-2 cursor-ew-resize items-center justify-end"
      >
        <span
          class="h-10 w-[2px] rounded-full transition-colors duration-150"
          [style.background-color]="isActiveResize() && activeAxis() === 'e' ? 'var(--accent-color)' : 'transparent'"
          [class.group-hover/e:bg-[var(--accent-color)]]="!(isActiveResize() && activeAxis() === 'e')"
        ></span>
      </div>

      <div
        role="separator"
        aria-orientation="horizontal"
        data-testid="widget-resize-s"
        (pointerdown)="emitResize($event, 's')"
        class="group/s absolute bottom-0 left-3 right-3 z-10 flex h-2 cursor-ns-resize items-end justify-center"
      >
        <span
          class="h-[2px] w-10 rounded-full transition-colors duration-150"
          [style.background-color]="isActiveResize() && activeAxis() === 's' ? 'var(--accent-color)' : 'transparent'"
          [class.group-hover/s:bg-[var(--accent-color)]]="!(isActiveResize() && activeAxis() === 's')"
        ></span>
      </div>

      <div
        role="button"
        aria-label="Resize widget"
        data-testid="widget-resize-handle"
        (pointerdown)="emitResize($event, 'se')"
        class="absolute bottom-1 right-1 z-20 flex h-5 w-5 cursor-nwse-resize items-end justify-end p-0.5 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100"
        [class.opacity-100]="isActiveResize()"
        [style.color]="isActiveResize() ? 'var(--accent-color)' : null"
      >
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" class="h-3 w-3">
          <path d="M10.5 3.5L3.5 10.5" />
          <path d="M10.5 7.5L7.5 10.5" />
        </svg>
      </div>
    </article>
  `,
})
export class AnalyticsWidgetCardComponent {
  readonly i18n = inject(I18nService);

  readonly widget = input.required<AnalyticsWidgetConfig>();
  readonly overview = input<AnalyticsOverviewResult | null>(null);
  readonly globalFilter = input<AnalyticsGlobalFilter>('30d');
  readonly colStart = input<number>(1);
  readonly rowStart = input<number>(1);
  readonly colSpan = input<number>(2);
  readonly rowSpan = input<number>(1);
  readonly isActiveDrag = input<boolean>(false);
  readonly isActiveResize = input<boolean>(false);
  readonly activeAxis = input<ResizeAxis | null>(null);

  readonly edit = output<AnalyticsWidgetConfig>();
  readonly rangeChange = output<{ id: string; timeRange: AnalyticsTimeRange }>();
  readonly startMove = output<{ id: string; event: PointerEvent }>();
  readonly startResize = output<{ id: string; axis: ResizeAxis; event: PointerEvent }>();

  readonly isInteracting = computed(() => this.isActiveDrag() || this.isActiveResize());
  readonly isMediumOrLarge = computed(() => this.colSpan() >= 3 || this.rowSpan() >= 2);
  readonly isLarge = computed(() => this.colSpan() >= 4 || this.rowSpan() >= 2);

  onHeaderPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, select, input, option')) {
      return;
    }
    this.startMove.emit({ id: this.widget().id, event });
  }

  emitResize(event: PointerEvent, axis: ResizeAxis): void {
    event.preventDefault();
    event.stopPropagation();
    this.startResize.emit({ id: this.widget().id, axis, event });
  }

  readonly effectiveRange = computed((): AnalyticsTimeRange => {
    const gf = this.globalFilter();
    return gf === 'custom' ? this.widget().timeRange : gf;
  });

  readonly effectiveRangeLabel = computed(() => {
    const r = this.effectiveRange();
    return r === 'all' ? 'ALL' : r.toUpperCase();
  });

  readonly selectedHabit = computed(() => {
    const list = this.overview()?.habits ?? [];
    const targetId = this.widget().entityId;
    if (targetId) {
      return list.find((h) => h.habit.id === targetId) ?? list[0] ?? null;
    }
    return list[0] ?? null;
  });

  readonly selectedState = computed(() => {
    const list = this.overview()?.states ?? [];
    const targetId = this.widget().entityId;
    if (targetId) {
      return list.find((s) => s.state.id === targetId) ?? list[0] ?? null;
    }
    return list[0] ?? null;
  });

  readonly filteredStatePoints = computed(() => {
    const s = this.selectedState();
    if (!s) return [];
    return filterStatePointsByRange(s.points, this.effectiveRange());
  });

  readonly filteredStateStats = computed(() => {
    const s = this.selectedState();
    return computeStateRangeStats(this.filteredStatePoints(), s?.state.decimalPlaces ?? 0);
  });

  readonly activityBars = computed((): MiniBarItem[] => {
    const list = this.overview()?.habits ?? [];
    const targetId = this.widget().entityId;
    const habits = targetId ? list.filter((h) => h.habit.id === targetId) : list;
    const byDate = new Map<string, number>();

    for (const h of habits) {
      const source = h.allEntries?.length ? h.allEntries : h.monthlyHeatmap;
      for (const cell of filterHeatmapCellsByRange(source, this.effectiveRange())) {
        byDate.set(cell.date, (byDate.get(cell.date) ?? 0) + (cell.completed ? 1 : 0));
      }
    }

    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, value]) => ({ label: date.slice(5), value }));
  });

  readonly totalCompletedInRange = computed(() => {
    return this.activityBars().reduce((sum, b) => sum + b.value, 0);
  });

  readonly bestStreak = computed(() => {
    const list = this.overview()?.habits ?? [];
    return list.reduce((max, h) => Math.max(max, h.currentStreak), 0);
  });

  readonly avgConsistency = computed(() => {
    const list = this.overview()?.habits ?? [];
    if (list.length === 0) return 0;
    return Math.round(list.reduce((sum, h) => sum + h.consistencyRate, 0) / list.length);
  });

  readonly overviewRings = computed((): ActivityRingItem[] => {
    const t = this.i18n.t().ui;
    const states = this.overview()?.states ?? [];
    const statePct =
      states.length === 0
        ? 0
        : Math.round((states.filter((s) => s.overallStats.recordedDays > 0).length / states.length) * 100);
    const goalPct = Math.round(this.overview()?.goalsSummary.averageActiveProgress ?? 0);

    return [
      { label: t.pulseHabits, valueText: `${this.avgConsistency()}%`, percent: this.avgConsistency(), color: 'var(--brand-series-1)' },
      { label: t.pulseStates, valueText: `${statePct}%`, percent: statePct, color: 'var(--brand-series-2)' },
      { label: t.pulseGoals, valueText: `${goalPct}%`, percent: goalPct, color: 'var(--brand-series-3)' },
    ];
  });

  readonly goalSegments = computed((): StackedBarSegment[] => {
    const g = this.overview()?.goalsSummary;
    const t = this.i18n.t().goals;
    return [
      { label: t.statusActive, value: g?.active ?? 0, color: 'var(--brand-series-1)' },
      { label: t.statusCompleted, value: g?.completed ?? 0, color: 'var(--brand-series-2)' },
      { label: t.statusDraft, value: g?.draft ?? 0, color: 'var(--brand-series-3)' },
      { label: t.statusAbandoned, value: g?.abandoned ?? 0, color: 'var(--brand-series-4)' },
    ];
  });
}
