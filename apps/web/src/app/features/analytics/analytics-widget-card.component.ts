import { Component, ViewChild, computed, inject, input, output } from '@angular/core';
import type {
  AnalyticsGlobalFilter,
  AnalyticsKpiMetric,
  AnalyticsOverviewResult,
  AnalyticsTimeRange,
  AnalyticsWidgetConfig,
  GoalStatus,
  GoalWithProgress,
  HabitAnalyticsSummary,
  HabitDayItem,
  HeatmapCell,
  StateAnalyticsPoint,
  StateAnalyticsSeries,
  StateDayItem,
  TodoChecklistItem,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityRingsComponent, type ActivityRingItem } from '../../shared/ui/activity-rings.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { MiniBarChartComponent, type MiniBarItem } from '../../shared/ui/mini-bar-chart.component';
import { StackedBarComponent, type StackedBarSegment } from '../../shared/ui/stacked-bar.component';
import { GoalCardComponent } from '../goals/goal-card.component';
import { HabitCardComponent } from '../habits/habit-card.component';
import { StateCardComponent } from '../states/state-card.component';
import type { ResizeAxis } from './analytics-grid.helper';
import {
  computeStateRangeStats,
  filterHeatmapCellsByRange,
  filterStatePointsByRange,
} from './analytics-range.helper';
import { AnalyticsWidgetEditFormComponent } from './analytics-widget-edit-form.component';
import {
  canResizeAxis,
  getWidgetSpec,
} from './analytics-widget-specs';
import { GroupWidgetComponent } from './group-widget.component';
import { HabitHeatmapComponent } from './habit-heatmap.component';
import { StateEvolutionChartComponent } from '../../shared/ui/state-evolution-chart.component';
import { TodoChecklistWidgetComponent } from './todo-checklist-widget.component';

interface KpiView {
  valueText: string;
  label: string;
  percent: number | null;
  isStreak: boolean;
}

function formatTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Widget modular del Bento Grid con giro 3D estrictamente dentro de su celda
 * (sin saltar de 1x1 a 2x2 al girar). Al pasar de edicion a visualizacion,
 * `commitAndClose()` guarda automaticamente los cambios.
 */
@Component({
  selector: 'app-analytics-widget-card',
  standalone: true,
  imports: [
    ActivityRingsComponent,
    AnalyticsWidgetEditFormComponent,
    GoalCardComponent,
    GroupWidgetComponent,
    HabitCardComponent,
    HabitHeatmapComponent,
    LineIconComponent,
    MiniBarChartComponent,
    StackedBarComponent,
    StateCardComponent,
    StateEvolutionChartComponent,
    TodoChecklistWidgetComponent,
  ],
  host: {
    class: 'relative flex min-h-0 flex-col',
    '[class.z-30]': 'isFlipped()',
    '[style.grid-column]': 'colStart() + " / span " + colSpan()',
    '[style.grid-row]': 'rowStart() + " / span " + rowSpan()',
    '[style.perspective]': '"1200px"',
  },
  styles: `
    .widget-flip-inner {
      position: relative;
      display: flex;
      flex: 1 1 0%;
      min-height: 0;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .widget-flip-inner.is-flipped {
      transform: rotateY(180deg);
    }
    .widget-flip-face {
      isolation: isolate;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      transform: translateZ(0);
    }
    .widget-flip-back {
      transform: rotateY(180deg) translateZ(0);
    }
  `,
  template: `
    <div class="widget-flip-inner" [class.is-flipped]="isFlipped()">
      <!-- ==================== CARA FRONTAL ==================== -->
      <article
        [style.border-color]="isInteracting() ? 'var(--accent-color)' : null"
        [class.select-none]="isInteracting()"
        [class.z-20]="isInteracting()"
        [class.pointer-events-none]="isFlipped()"
        class="@container widget-flip-face bento-card group relative flex h-full w-full flex-col justify-between overflow-hidden p-2.5 @[240px]:p-3.5"
      >
        <span
          data-testid="widget-size-badge"
          class="pointer-events-none absolute bottom-2 left-2 z-20 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold transition-opacity duration-150"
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
          class="flex shrink-0 cursor-grab items-start justify-between gap-1.5 active:cursor-grabbing"
        >
          <div class="min-w-0 flex-1">
            <div class="flex min-w-0 items-center gap-1">
              <span class="hidden shrink-0 text-[var(--text-muted)] opacity-0 transition-opacity @[175px]:inline-flex group-hover:opacity-100">
                <app-line-icon name="drag" [size]="11" />
              </span>
              <h3 class="min-w-0 truncate text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {{ widget().title }}
              </h3>
              @if (spec().usesTimeRange && !isCompactCell()) {
                <span class="hidden shrink-0 rounded-md bg-[var(--bg-primary)] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--accent-color)] @[210px]:inline-flex">
                  {{ effectiveRangeLabel() }}
                </span>
              }
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            @if (spec().usesTimeRange && globalFilter() === 'custom' && !isCompactCell()) {
              <select
                [value]="widget().timeRange"
                (change)="rangeChange.emit({ id: widget().id, timeRange: $any($event.target).value })"
                class="glass-control hidden rounded-md px-1 py-0.5 font-mono text-[9px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)] @[260px]:block"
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
              [attr.data-testid]="'widget-edit-' + widget().id"
              (click)="requestFlip.emit(widget().id)"
              [title]="i18n.t().analytics.editWidget"
              class="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <app-line-icon name="edit" [size]="12" />
            </button>
          </div>
        </header>

        <div class="mt-1.5 flex min-h-0 flex-1 flex-col overflow-hidden">
          @switch (widget().chartType) {
            @case ('todo') {
              <app-todo-checklist-widget
                [items]="widget().todoItems ?? []"
                [rowSpan]="rowSpan()"
                (itemsChange)="todoItemsChange.emit({ id: widget().id, items: $event })"
              />
            }

            @case ('rings') {
              @if (colSpan() === 1 && rowSpan() === 1) {
                <div class="flex flex-1 items-center justify-center">
                  <app-activity-rings [rings]="overviewRings()" [size]="68" [compact]="true" [showLegend]="false" />
                </div>
              } @else {
                <div class="flex flex-1 items-center">
                  <app-activity-rings class="w-full" [rings]="overviewRings()" [size]="116" [compact]="false" [showLegend]="true" />
                </div>
              }
            }

            @case ('kpi') {
              @if (colSpan() === 1) {
                <div class="flex flex-1 flex-col items-center justify-center text-center">
                  <p class="w-full truncate font-mono text-2xl font-bold leading-none text-[var(--accent-color)] sm:text-[28px]">
                    {{ kpiView().valueText }}
                  </p>
                  <p class="mt-1.5 w-full truncate font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                    {{ kpiView().label }}
                  </p>
                </div>
              } @else {
                <div class="flex flex-1 items-center justify-between gap-2 @[230px]:gap-3">
                  <div class="min-w-0">
                    <p class="truncate font-mono text-xl font-bold leading-none text-[var(--accent-color)] @[230px]:text-2xl @[300px]:text-3xl">
                      {{ kpiView().valueText }}
                    </p>
                    <p class="mt-1 truncate font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {{ kpiView().label }}
                    </p>
                  </div>
                  <div class="flex min-w-0 flex-1 flex-col items-end justify-center gap-1.5">
                    @if (widget().description) {
                      <p class="hidden line-clamp-2 text-right text-[11px] text-[var(--text-muted)] @[230px]:block">
                        {{ widget().description }}
                      </p>
                    }
                    @if (kpiView().percent !== null) {
                      <div class="h-1.5 w-full max-w-[120px] overflow-hidden rounded-full bg-[rgba(238,227,225,0.12)]">
                        <div class="h-full rounded-full bg-[var(--accent-color)]" [style.width.%]="kpiView().percent"></div>
                      </div>
                    } @else if (kpiView().isStreak) {
                      <app-line-icon name="flame" [size]="20" [animated]="true" class="text-[var(--accent-color)]" />
                    }
                  </div>
                </div>
              }
            }

            @case ('stacked-bar') {
              <div class="flex h-full flex-col justify-between gap-2">
                <div class="flex items-baseline justify-between">
                  <span class="font-mono text-xl font-bold text-[var(--accent-color)]">
                    {{ overview()?.goalsSummary?.averageActiveProgress ?? 0 }}%
                  </span>
                  <span class="font-mono text-[11px] text-[var(--text-muted)]">
                    {{ overview()?.goalsSummary?.active ?? 0 }} / {{ overview()?.goalsSummary?.total ?? 0 }}
                  </span>
                </div>
                <app-stacked-bar [segments]="goalSegments()" [showLegend]="rowSpan() >= 2" />
              </div>
            }

            @case ('bar') {
              <div class="flex h-full min-h-0 flex-col justify-between gap-2">
                <div class="flex shrink-0 items-baseline justify-between gap-2 font-mono">
                  <span class="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {{ barEntityTitle() }}
                  </span>
                  <span class="shrink-0 text-[11px] font-bold text-[var(--accent-color)]">
                    {{ barHighlightText() }}
                  </span>
                </div>
                <app-mini-bar-chart
                  class="min-h-0 flex-1"
                  [items]="activityBars()"
                  [fillHeight]="true"
                  [showAxisLabels]="colSpan() >= 3"
                />
              </div>
            }

            @case ('heatmap') {
              @if (widget().entityType === 'state' ? selectedState() : selectedHabit()) {
                <div class="flex min-h-0 flex-1 flex-col justify-between gap-1.5 overflow-hidden">
                  @if (colSpan() >= 3) {
                    <div class="flex shrink-0 items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                      <span class="truncate font-semibold text-[var(--text-primary)]">{{ heatmapEntityTitle() }}</span>
                      <span class="shrink-0 text-[var(--accent-color)]">{{ heatmapMetricsText() }}</span>
                    </div>
                  }
                  <app-habit-heatmap
                    class="min-h-0 flex-1"
                    [cells]="heatmapCells()"
                    [compact]="true"
                    [colSpan]="colSpan()"
                    [timeRange]="effectiveRange()"
                    [isState]="widget().entityType === 'state'"
                    [showDayNumbers]="colSpan() >= 4"
                  />
                </div>
              } @else {
                <p class="py-6 text-center text-xs text-[var(--text-muted)]">
                  {{ widget().entityType === 'state' ? i18n.t().analytics.noStates : i18n.t().analytics.noHabits }}
                </p>
              }
            }

            @case ('area') {
              @if (areaPoints().length > 0) {
                <div class="flex min-h-0 flex-1 flex-col justify-between gap-1.5 overflow-hidden">
                  <div class="flex shrink-0 flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                    <span class="truncate font-semibold text-[var(--text-primary)]">{{ areaEntityTitle() }}</span>
                    <span>
                      Avg <strong class="text-[var(--accent-color)]">{{ areaStats().average ?? '—' }}</strong>
                      @if (colSpan() >= 3) {
                        <span class="ml-2">Min {{ areaStats().min ?? '—' }}</span>
                        <span class="ml-2">Max {{ areaStats().max ?? '—' }}</span>
                      }
                    </span>
                  </div>
                  <div class="min-h-0 flex-1 overflow-hidden">
                    <app-state-evolution-chart
                      [points]="areaPoints()"
                      [minScale]="areaMinScale()"
                      [maxScale]="areaMaxScale()"
                      [unit]="areaUnit()"
                      [average]="areaStats().average"
                      [fitContainer]="true"
                    />
                  </div>
                </div>
              } @else {
                <p class="py-6 text-center text-xs text-[var(--text-muted)]">{{ i18n.t().analytics.noStatePoints }}</p>
              }
            }

            @case ('goal-card') {
              @if (selectedGoal(); as g) {
                <app-goal-card
                  class="min-h-0 flex-1"
                  [item]="g"
                  [viewMode]="colSpan() >= 3 ? 'list' : 'board'"
                  [showActions]="false"
                  [compactWidget]="true"
                  (toggleMilestone)="toggleGoalMilestone.emit($event)"
                  (transition)="transitionGoal.emit($event)"
                />
              } @else {
                <p class="flex flex-1 items-center justify-center text-center text-xs text-[var(--text-muted)]">
                  {{ i18n.t().analytics.groupSelectGoal }}
                </p>
              }
            }

            @case ('habit-card') {
              @if (selectedHabitDay(); as hd) {
                <app-habit-card
                  class="min-h-0 flex-1"
                  [item]="hd"
                  [summary]="selectedHabit()"
                  heatmapRange="WEEK"
                  [selectedDate]="todayKey"
                  [todayDate]="todayKey"
                  [showActions]="false"
                  (toggleBoolean)="toggleHabitBoolean.emit({ habitId: hd.habit.id, completed: $event })"
                  (changeValue)="changeHabitValue.emit({ habitId: hd.habit.id, value: $event })"
                />
              } @else {
                <p class="flex flex-1 items-center justify-center text-center text-xs text-[var(--text-muted)]">
                  {{ i18n.t().analytics.noHabits }}
                </p>
              }
            }

            @case ('state-card') {
              @if (selectedStateDay(); as sd) {
                <app-state-card
                  class="min-h-0 flex-1"
                  [item]="sd"
                  [series]="selectedState()"
                  chartRange="WEEK"
                  [selectedDate]="todayKey"
                  [todayDate]="todayKey"
                  [showActions]="false"
                  [compactWidget]="true"
                  [showChart]="colSpan() >= 4"
                  [fitChart]="true"
                  (changeValue)="logStateValue.emit({ stateId: sd.state.id, value: $event })"
                />
              } @else {
                <p class="flex flex-1 items-center justify-center text-center text-xs text-[var(--text-muted)]">
                  {{ i18n.t().analytics.noStates }}
                </p>
              }
            }

            @case ('group-summary') {
              <app-group-widget
                mode="summary"
                [members]="widget().groupMembers ?? []"
                [colSpan]="colSpan()"
                [rowSpan]="rowSpan()"
                [habitDays]="habitDays()"
                [stateDays]="stateDays()"
                [goals]="goals()"
                [habitSummaries]="overview()?.habits ?? []"
                [stateSeries]="overview()?.states ?? []"
              />
            }

            @case ('group-actions') {
              <app-group-widget
                mode="actions"
                [members]="widget().groupMembers ?? []"
                [colSpan]="colSpan()"
                [rowSpan]="rowSpan()"
                [habitDays]="habitDays()"
                [stateDays]="stateDays()"
                [goals]="goals()"
                [habitSummaries]="overview()?.habits ?? []"
                [stateSeries]="overview()?.states ?? []"
                (toggleHabitBoolean)="toggleHabitBoolean.emit($event)"
                (changeHabitValue)="changeHabitValue.emit($event)"
                (logStateValue)="logStateValue.emit($event)"
                (toggleGoalMilestone)="toggleGoalMilestone.emit($event)"
              />
            }
          }
        </div>

        <!-- Resize handles -->
        @if (!isFlipped() && canResizeE()) {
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
        }

        @if (!isFlipped() && canResizeS()) {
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
        }

        @if (!isFlipped() && canResizeSE()) {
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
        }
      </article>

      <!-- ==================== CARA TRASERA (SIEMPRE DENTRO DE SU CELDA) ==================== -->
      <article
        [attr.data-testid]="'widget-back-' + widget().id"
        [class.pointer-events-none]="!isFlipped()"
        class="@container widget-flip-face widget-flip-back bento-card absolute inset-0 flex h-full w-full flex-col justify-between overflow-hidden border-[var(--accent-color)] bg-[var(--bg-card)] p-2 @[220px]:p-3.5"
      >
        <app-analytics-widget-edit-form
          [widget]="widget()"
          [habits]="habits()"
          [states]="states()"
          [goals]="goals()"
          [active]="isFlipped()"
          [compactCell]="isCompactCell()"
          mode="card"
          (commitClose)="commitFlipClose.emit($event)"
          (deleteWidget)="deleteWidget.emit($event)"
        />
      </article>
    </div>
  `,
})
export class AnalyticsWidgetCardComponent {
  @ViewChild(AnalyticsWidgetEditFormComponent) private editForm?: AnalyticsWidgetEditFormComponent;

  readonly i18n = inject(I18nService);
  protected readonly Math = Math;
  readonly todayKey = formatTodayKey();

  readonly widget = input.required<AnalyticsWidgetConfig>();
  readonly overview = input<AnalyticsOverviewResult | null>(null);
  readonly habits = input<ReadonlyArray<HabitAnalyticsSummary>>([]);
  readonly states = input<ReadonlyArray<StateAnalyticsSeries>>([]);
  readonly habitDays = input<ReadonlyArray<HabitDayItem>>([]);
  readonly stateDays = input<ReadonlyArray<StateDayItem>>([]);
  readonly goals = input<ReadonlyArray<GoalWithProgress>>([]);
  readonly globalFilter = input<AnalyticsGlobalFilter>('30d');
  readonly colStart = input<number>(1);
  readonly rowStart = input<number>(1);
  readonly colSpan = input<number>(2);
  readonly rowSpan = input<number>(1);
  readonly isActiveDrag = input<boolean>(false);
  readonly isActiveResize = input<boolean>(false);
  readonly activeAxis = input<ResizeAxis | null>(null);
  readonly isFlipped = input<boolean>(false);

  readonly requestFlip = output<string>();
  readonly commitFlipClose = output<AnalyticsWidgetConfig>();
  readonly deleteWidget = output<string>();
  readonly rangeChange = output<{ id: string; timeRange: AnalyticsTimeRange }>();
  readonly startMove = output<{ id: string; event: PointerEvent }>();
  readonly startResize = output<{ id: string; axis: ResizeAxis; event: PointerEvent }>();
  readonly todoItemsChange = output<{ id: string; items: TodoChecklistItem[] }>();
  readonly toggleHabitBoolean = output<{ habitId: string; completed: boolean }>();
  readonly changeHabitValue = output<{ habitId: string; value: number }>();
  readonly logStateValue = output<{ stateId: string; value: number | null }>();
  readonly toggleGoalMilestone = output<{
    goalId: string;
    milestoneId: string;
    completed: boolean;
  }>();
  readonly transitionGoal = output<{ id: string; nextStatus: GoalStatus }>();

  readonly spec = computed(() => getWidgetSpec(this.widget().chartType));
  readonly canResizeE = computed(() => canResizeAxis(this.widget().chartType, 'e'));
  readonly canResizeS = computed(() => canResizeAxis(this.widget().chartType, 's'));
  readonly canResizeSE = computed(() => canResizeAxis(this.widget().chartType, 'se'));
  readonly isCompactCell = computed(() => this.colSpan() === 1 || this.rowSpan() === 1);
  readonly isInteracting = computed(() => this.isActiveDrag() || this.isActiveResize());
  readonly discreteHabits = computed(() =>
    this.habits().filter((h) => h.habit.modality === 'DISCRETE'),
  );

  buildUpdatedConfig(): AnalyticsWidgetConfig {
    return this.editForm ? this.editForm.buildUpdatedConfig() : this.widget();
  }

  onHeaderPointerDown(event: PointerEvent): void {
    if (this.isFlipped()) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, select, input, option')) return;
    this.startMove.emit({ id: this.widget().id, event });
  }

  emitResize(event: PointerEvent, axis: ResizeAxis): void {
    if (this.isFlipped()) return;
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
    if (targetId) return list.find((h) => h.habit.id === targetId) ?? list[0] ?? null;
    return list[0] ?? null;
  });

  readonly selectedDiscreteHabit = computed(() => {
    const list = this.discreteHabits();
    const targetId = this.widget().entityId;
    if (targetId) return list.find((h) => h.habit.id === targetId) ?? list[0] ?? null;
    return list[0] ?? null;
  });

  readonly selectedHabitDay = computed(() => {
    const list = this.habitDays();
    const targetId = this.widget().entityId;
    if (targetId) return list.find((h) => h.habit.id === targetId) ?? list[0] ?? null;
    return list[0] ?? null;
  });

  readonly selectedState = computed(() => {
    const list = this.overview()?.states ?? [];
    const targetId = this.widget().entityId;
    if (targetId) return list.find((s) => s.state.id === targetId) ?? list[0] ?? null;
    return list[0] ?? null;
  });

  readonly selectedStateDay = computed(() => {
    const list = this.stateDays();
    const targetId = this.widget().entityId;
    if (targetId) return list.find((s) => s.state.id === targetId) ?? list[0] ?? null;
    return list[0] ?? null;
  });

  readonly selectedGoal = computed((): GoalWithProgress | null => {
    const list = this.goals();
    const targetId = this.widget().entityId;
    if (targetId) return list.find((g) => g.goal.id === targetId) ?? list[0] ?? null;
    return list[0] ?? null;
  });

  // ---------- Barras (habitos discretos o estados) ----------
  readonly activityBars = computed((): MiniBarItem[] => {
    if (this.widget().entityType === 'state') {
      const s = this.selectedState();
      if (!s) return [];
      return filterStatePointsByRange(s.points, this.effectiveRange())
        .filter((p) => p.value !== null)
        .slice(-14)
        .map((p) => ({ label: p.date.slice(5), value: p.value ?? 0 }));
    }

    const h = this.selectedDiscreteHabit();
    if (!h) return [];
    const source = h.allEntries?.length ? h.allEntries : h.monthlyHeatmap;
    return filterHeatmapCellsByRange(source, this.effectiveRange())
      .slice(-14)
      .map((c) => ({ label: c.date.slice(5), value: c.value }));
  });

  readonly barEntityTitle = computed(() => {
    if (this.widget().entityType === 'state') {
      return this.selectedState()?.state.name ?? this.i18n.t().states.title;
    }
    return this.selectedDiscreteHabit()?.habit.name ?? this.i18n.t().habits.discreteOption;
  });

  readonly barHighlightText = computed(() => {
    const bars = this.activityBars();
    if (bars.length === 0) return '—';
    const max = Math.max(...bars.map((b) => b.value));
    return `max ${Math.round(max * 10) / 10}`;
  });

  // ---------- Heatmap (habitos o estados) ----------
  readonly heatmapCells = computed((): HeatmapCell[] => {
    if (this.widget().entityType === 'state') {
      const s = this.selectedState();
      if (!s) return [];
      const range = Math.max(0.0001, s.state.maxScale - s.state.minScale);
      return filterStatePointsByRange(s.points, this.effectiveRange()).map((p) => {
        if (p.value === null) return { date: p.date, completed: false, value: 0, level: 0 };
        const ratio = Math.max(0, Math.min(1, (p.value - s.state.minScale) / range));
        const level = Math.max(1, Math.min(4, Math.ceil(ratio * 4)));
        return { date: p.date, completed: true, value: p.value, level };
      });
    }

    const h = this.selectedHabit();
    if (!h) return [];
    const source = h.allEntries?.length ? h.allEntries : h.monthlyHeatmap;
    return filterHeatmapCellsByRange(source, this.effectiveRange());
  });

  readonly heatmapEntityTitle = computed(() =>
    this.widget().entityType === 'state'
      ? (this.selectedState()?.state.name ?? '')
      : (this.selectedHabit()?.habit.name ?? ''),
  );

  readonly heatmapMetricsText = computed(() => {
    if (this.widget().entityType === 'state') {
      const s = this.selectedState();
      if (!s) return '';
      const avg = s.overallStats.average !== null ? s.overallStats.average.toFixed(1) : '—';
      return `${avg} · ${s.overallStats.recordedDays}d`;
    }
    const h = this.selectedHabit();
    if (!h) return '';
    return `${h.currentStreak}d · ${h.consistencyRate}%`;
  });

  // ---------- Area (estados o habitos discretos) ----------
  readonly areaPoints = computed((): StateAnalyticsPoint[] => {
    if (this.widget().entityType === 'habit') {
      const h = this.selectedDiscreteHabit();
      if (!h) return [];
      const source = h.allEntries?.length ? h.allEntries : h.monthlyHeatmap;
      return filterHeatmapCellsByRange(source, this.effectiveRange()).map((c) => ({
        date: c.date,
        value: c.value,
      }));
    }
    const s = this.selectedState();
    if (!s) return [];
    return filterStatePointsByRange(s.points, this.effectiveRange());
  });

  readonly areaEntityTitle = computed(() =>
    this.widget().entityType === 'habit'
      ? (this.selectedDiscreteHabit()?.habit.name ?? '')
      : (this.selectedState()?.state.name ?? ''),
  );

  readonly areaMinScale = computed(() =>
    this.widget().entityType === 'habit' ? 0 : (this.selectedState()?.state.minScale ?? 0),
  );

  readonly areaMaxScale = computed(() => {
    if (this.widget().entityType === 'habit') {
      const vals = this.areaPoints().map((p) => p.value ?? 0);
      return Math.max(1, ...vals, this.selectedDiscreteHabit()?.habit.targetThreshold ?? 1);
    }
    return this.selectedState()?.state.maxScale ?? 10;
  });

  readonly areaUnit = computed(() =>
    this.widget().entityType === 'habit'
      ? (this.selectedDiscreteHabit()?.habit.unit ?? '')
      : (this.selectedState()?.state.unit ?? ''),
  );

  readonly areaStats = computed(() =>
    computeStateRangeStats(
      this.areaPoints(),
      this.widget().entityType === 'habit' ? 1 : (this.selectedState()?.state.decimalPlaces ?? 0),
    ),
  );

  // ---------- KPI universal ----------
  readonly bestStreak = computed(() =>
    (this.overview()?.habits ?? []).reduce((max, h) => Math.max(max, h.currentStreak), 0),
  );

  readonly avgConsistency = computed(() => {
    const list = this.overview()?.habits ?? [];
    if (list.length === 0) return 0;
    return Math.round(list.reduce((sum, h) => sum + h.consistencyRate, 0) / list.length);
  });

  readonly kpiView = computed((): KpiView => {
    const t = this.i18n.t().analytics;
    const metric = this.widget().kpiMetric ?? 'completed_days';
    const entityType = this.widget().entityType;

    if (entityType === 'habit') {
      const h = this.selectedHabit();
      if (!h) return { valueText: '—', label: t.kpiCurrentStreak, percent: null, isStreak: false };
      if (metric === 'current_streak') return { valueText: `${h.currentStreak}d`, label: t.kpiCurrentStreak, percent: null, isStreak: true };
      if (metric === 'max_streak') return { valueText: `${h.maxStreak}d`, label: t.kpiMaxStreak, percent: null, isStreak: true };
      if (metric === 'consistency_rate') return { valueText: `${h.consistencyRate}%`, label: t.kpiConsistencyRate, percent: h.consistencyRate, isStreak: false };
      if (metric === 'total_volume') {
        const vol = (h.allEntries?.length ? h.allEntries : h.monthlyHeatmap).reduce((s, c) => s + c.value, 0);
        return { valueText: `${Math.round(vol)}`, label: t.kpiTotalVolume, percent: null, isStreak: false };
      }
      return { valueText: `${h.totalCompletedDays}`, label: t.kpiCompletedDays, percent: null, isStreak: false };
    }

    if (entityType === 'state') {
      const s = this.selectedState();
      if (!s) return { valueText: '—', label: t.kpiStateAverage, percent: null, isStreak: false };
      const st = s.overallStats;
      if (metric === 'state_min') return { valueText: st.min !== null ? `${st.min}` : '—', label: t.kpiStateMin, percent: null, isStreak: false };
      if (metric === 'state_max') return { valueText: st.max !== null ? `${st.max}` : '—', label: t.kpiStateMax, percent: null, isStreak: false };
      if (metric === 'state_coverage') return { valueText: `${st.recordedDays}d`, label: t.kpiStateCoverage, percent: null, isStreak: false };
      return { valueText: st.average !== null ? `${st.average.toFixed(1)}` : '—', label: t.kpiStateAverage, percent: null, isStreak: false };
    }

    if (entityType === 'goal') {
      const g = this.selectedGoal();
      if (!g) return { valueText: '—', label: t.kpiGoalProgress, percent: null, isStreak: false };
      if (metric === 'goal_days_left') {
        const due = g.goal.deadline ?? g.periodProgress?.periodEnd;
        if (!due) return { valueText: '—', label: t.kpiGoalDaysLeft, percent: null, isStreak: false };
        const [y, m, d] = due.split('-').map(Number);
        const now = new Date();
        const diff = Math.round((Date.UTC(y!, m! - 1, d!) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);
        return { valueText: `${diff}d`, label: t.kpiGoalDaysLeft, percent: null, isStreak: false };
      }
      const pct = Math.round(g.overallProgress);
      return { valueText: `${pct}%`, label: t.kpiGoalProgress, percent: pct, isStreak: false };
    }

    // Global
    if (metric === 'current_streak') return { valueText: `${this.bestStreak()}d`, label: t.kpiCurrentStreak, percent: null, isStreak: true };
    if (metric === 'consistency_rate') return { valueText: `${this.avgConsistency()}%`, label: t.kpiConsistencyRate, percent: this.avgConsistency(), isStreak: false };
    if (metric === 'goals_avg_progress') {
      const pct = Math.round(this.overview()?.goalsSummary.averageActiveProgress ?? 0);
      return { valueText: `${pct}%`, label: t.kpiGoalsAvgProgress, percent: pct, isStreak: false };
    }
    const completed = (this.overview()?.habits ?? []).reduce((sum, h) => sum + h.totalCompletedDays, 0);
    return { valueText: `${completed}`, label: t.kpiCompletedDays, percent: null, isStreak: false };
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
