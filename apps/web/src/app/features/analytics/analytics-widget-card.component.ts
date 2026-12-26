import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import type {
  AnalyticsGlobalFilter,
  AnalyticsGroupMember,
  AnalyticsOverviewResult,
  AnalyticsTimeRange,
  AnalyticsWidgetConfig,
  GoalStatus,
  GoalWithProgress,
  HabitAnalyticsSummary,
  HabitDayItem,
  StateAnalyticsSeries,
  StateDayItem,
  TodoChecklistItem,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityRingsComponent, type ActivityRingItem } from '../../shared/ui/activity-rings.component';
import { FloatingInputComponent } from '../../shared/ui/floating-input.component';
import { HoldButtonComponent } from '../../shared/ui/hold-button.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { MiniBarChartComponent, type MiniBarItem } from '../../shared/ui/mini-bar-chart.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { StackedBarComponent, type StackedBarSegment } from '../../shared/ui/stacked-bar.component';
import { GoalCardComponent } from '../goals/goal-card.component';
import type { ResizeAxis } from './analytics-grid.helper';
import {
  computeStateRangeStats,
  filterHeatmapCellsByRange,
  filterStatePointsByRange,
} from './analytics-range.helper';
import {
  canResizeAxis,
  formatAllowedSizesHint,
  getWidgetSpec,
} from './analytics-widget-specs';
import { GroupWidgetComponent } from './group-widget.component';
import { HabitHeatmapComponent } from './habit-heatmap.component';
import { StateEvolutionChartComponent } from './state-evolution-chart.component';
import { TodoChecklistWidgetComponent } from './todo-checklist-widget.component';

type GroupTab = 'habit' | 'state' | 'goal';

/**
 * Widget modular del Bento Grid con giro 3D in-place (180° en eje Y) para
 * personalizarse sin modal. Al pasar de edicion a visualizacion, `commitAndClose()`
 * emite la configuracion actualizada para guardarla automaticamente.
 */
@Component({
  selector: 'app-analytics-widget-card',
  standalone: true,
  imports: [
    ActivityRingsComponent,
    FloatingInputComponent,
    GoalCardComponent,
    GroupWidgetComponent,
    HabitHeatmapComponent,
    HoldButtonComponent,
    LineIconComponent,
    MiniBarChartComponent,
    SegmentedTabsComponent,
    StackedBarComponent,
    StateEvolutionChartComponent,
    TodoChecklistWidgetComponent,
  ],
  host: {
    class: 'relative flex min-h-0 flex-col',
    '[class.z-30]': 'isFlipped()',
    '[class.overflow-visible]': 'isFlipped()',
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
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
    }
    .widget-flip-back {
      transform: rotateY(180deg);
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
        class="widget-flip-face bento-card group relative flex h-full w-full flex-col justify-between overflow-hidden p-3.5"
      >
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
          class="flex shrink-0 cursor-grab items-start justify-between gap-2 active:cursor-grabbing"
        >
          <div class="min-w-0 flex-1 pr-10">
            <div class="flex items-center gap-1.5">
              <span class="text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100">
                <app-line-icon name="drag" [size]="12" />
              </span>
              <h3 class="truncate text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {{ widget().title }}
              </h3>
              @if (spec().usesTimeRange && isMediumOrLarge()) {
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
            @if (spec().usesTimeRange && globalFilter() === 'custom') {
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
              [attr.data-testid]="'widget-edit-' + widget().id"
              (click)="requestFlip.emit(widget().id)"
              [title]="i18n.t().analytics.editWidget"
              class="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <app-line-icon name="edit" [size]="12" />
            </button>
          </div>
        </header>

        <div class="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden">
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
                  <app-activity-rings [rings]="overviewRings()" [size]="68" [compact]="false" />
                </div>
              } @else if (rowSpan() === 1) {
                <div class="flex flex-1 items-center">
                  <app-activity-rings class="w-full" [rings]="overviewRings()" [size]="56" [compact]="true" />
                </div>
              } @else {
                <div class="flex flex-1 flex-col justify-between gap-2">
                  <app-activity-rings [rings]="overviewRings()" [size]="isLarge() ? 124 : 96" [compact]="colSpan() >= 3" />
                  @if (colSpan() >= 3) {
                    <div class="flex items-center justify-between border-t border-[var(--border-divider)] pt-2 font-mono text-[11px] text-[var(--text-muted)]">
                      <span>{{ bestStreak() }}d {{ i18n.t().ui.overviewBestStreak }}</span>
                      <span>{{ overview()?.goalsSummary?.active ?? 0 }} {{ i18n.t().ui.overviewActiveGoals }}</span>
                    </div>
                  }
                </div>
              }
            }

            @case ('stacked-bar') {
              <div class="flex h-full flex-col justify-between gap-2.5">
                <div class="flex items-baseline justify-between">
                  <span class="font-mono text-2xl font-bold text-[var(--accent-color)]">
                    {{ overview()?.goalsSummary?.averageActiveProgress ?? 0 }}%
                  </span>
                  <span class="font-mono text-xs text-[var(--text-muted)]">
                    {{ overview()?.goalsSummary?.active ?? 0 }} / {{ overview()?.goalsSummary?.total ?? 0 }}
                  </span>
                </div>
                <app-stacked-bar [segments]="goalSegments()" />
                @if (rowSpan() >= 2) {
                  <div class="grid grid-cols-2 gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                    @for (seg of goalSegments(); track seg.label) {
                      <div class="flex items-center justify-between rounded-lg bg-[var(--bg-primary)] px-2 py-1">
                        <span class="truncate">{{ seg.label }}</span>
                        <span class="font-bold text-[var(--text-primary)]">{{ seg.value }}</span>
                      </div>
                    }
                  </div>
                }
              </div>
            }

            @case ('bar') {
              <div class="flex h-full flex-col justify-between gap-2">
                @if (rowSpan() >= 2 || colSpan() >= 3) {
                  <div class="flex items-baseline justify-between font-mono">
                    <span class="text-2xl font-bold text-[var(--text-primary)]">{{ totalCompletedInRange() }}</span>
                    <div class="flex items-center gap-3 text-[11px]">
                      @if (colSpan() >= 4) {
                        <span class="text-[var(--text-muted)]">{{ avgConsistency() }}%</span>
                      }
                      <span class="font-semibold text-[var(--accent-color)]">{{ bestStreak() }}d</span>
                    </div>
                  </div>
                }
                <app-mini-bar-chart [items]="activityBars()" [height]="rowSpan() >= 2 ? 104 : 56" />
              </div>
            }

            @case ('heatmap') {
              @if (selectedHabit(); as h) {
                <div class="flex flex-1 flex-col justify-between gap-2">
                  @if (rowSpan() >= 2 || colSpan() >= 4) {
                    <div class="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--text-muted)]">
                      <span class="truncate font-semibold text-[var(--text-primary)]">{{ h.habit.name }}</span>
                      <span class="text-[var(--accent-color)]">{{ h.currentStreak }}d</span>
                      <span>{{ h.consistencyRate }}%</span>
                    </div>
                  }
                  <app-habit-heatmap
                    [cells]="effectiveRange() === '30d' || effectiveRange() === '7d' || effectiveRange() === '1d' ? h.monthlyHeatmap : h.annualHeatmap"
                    [mode]="effectiveRange() === '30d' || effectiveRange() === '7d' || effectiveRange() === '1d' ? 'month' : 'year'"
                  />
                  @if (rowSpan() >= 3) {
                    <div class="flex items-center gap-4 border-t border-[var(--border-divider)] pt-2 font-mono text-[11px] text-[var(--text-muted)]">
                      <span>{{ i18n.t().analytics.totalCompleted }}: <strong class="text-[var(--text-primary)]">{{ h.totalCompletedDays }}</strong></span>
                      <span>{{ i18n.t().analytics.maxStreak }}: <strong class="text-[var(--accent-color)]">{{ h.maxStreak }}d</strong></span>
                    </div>
                  }
                </div>
              } @else {
                <p class="py-6 text-center text-xs text-[var(--text-muted)]">{{ i18n.t().analytics.noHabits }}</p>
              }
            }

            @case ('area') {
              @if (selectedState(); as s) {
                <div class="flex flex-1 flex-col justify-between gap-2">
                  @if (colSpan() >= 3 || rowSpan() >= 2) {
                    <div class="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--text-muted)]">
                      <span class="truncate font-semibold text-[var(--text-primary)]">{{ s.state.name }}</span>
                      <span>Avg <strong class="text-[var(--accent-color)]">{{ filteredStateStats().average ?? '—' }}</strong></span>
                      @if (colSpan() >= 3) {
                        <span>Min {{ filteredStateStats().min ?? '—' }}</span>
                        <span>Max {{ filteredStateStats().max ?? '—' }}</span>
                      }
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
                  @if (colSpan() >= 6 && s.linkedGoals.length > 0) {
                    <div class="flex flex-wrap items-center gap-2 border-t border-[var(--border-divider)] pt-2 text-[10px] text-[var(--text-muted)]">
                      <span>{{ i18n.t().analytics.linkedGoalsTitle }}:</span>
                      @for (g of s.linkedGoals.slice(0, 3); track g.id) {
                        <span class="rounded bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[var(--text-primary)]">
                          {{ g.title }} ({{ Math.round(g.overallProgress) }}%)
                        </span>
                      }
                    </div>
                  }
                </div>
              } @else {
                <p class="py-6 text-center text-xs text-[var(--text-muted)]">{{ i18n.t().analytics.noStates }}</p>
              }
            }

            @case ('kpi') {
              <div class="flex h-full flex-col justify-end gap-1.5">
                <div class="flex items-end justify-between gap-2">
                  <p class="font-mono text-4xl font-bold leading-none text-[var(--accent-color)]">
                    {{ totalCompletedInRange() }}
                  </p>
                  @if (colSpan() >= 2) {
                    <div class="flex items-center gap-1 font-mono text-xs text-[var(--text-muted)]">
                      <app-line-icon name="flame" [size]="14" [animated]="bestStreak() > 0" class="text-[var(--accent-color)]" />
                      <span>{{ bestStreak() }}d</span>
                    </div>
                  }
                </div>
                <p class="font-mono text-[11px] text-[var(--text-muted)]">
                  {{ bestStreak() }}d · {{ avgConsistency() }}%
                </p>
                @if (rowSpan() >= 2) {
                  <div class="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(238,227,225,0.12)]">
                    <div class="h-full rounded-full bg-[var(--accent-color)]" [style.width.%]="avgConsistency()"></div>
                  </div>
                }
              </div>
            }

            @case ('goal-card') {
              @if (selectedGoal(); as g) {
                <app-goal-card
                  class="min-h-0 flex-1"
                  [item]="g"
                  [viewMode]="colSpan() >= 3 ? 'list' : 'board'"
                  (toggleMilestone)="toggleGoalMilestone.emit($event)"
                  (transition)="transitionGoal.emit($event)"
                />
              } @else {
                <p class="flex flex-1 items-center justify-center text-center text-xs text-[var(--text-muted)]">
                  {{ i18n.t().analytics.groupSelectGoal }}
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

        <!-- Resize handles (ocultos cuando la tarjeta esta girada) -->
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

      <!-- ==================== CARA TRASERA (FORMULARIO) ==================== -->
      <article
        [attr.data-testid]="'widget-back-' + widget().id"
        [class.pointer-events-none]="!isFlipped()"
        [class.min-h-[260px]]="isFlipped() && isCompactCell()"
        [class.min-w-[260px]]="isFlipped() && colSpan() === 1"
        [class.shadow-2xl]="isFlipped() && isCompactCell()"
        class="widget-flip-face widget-flip-back bento-card absolute inset-0 flex h-full w-full flex-col justify-between overflow-hidden border-[var(--accent-color)] bg-[var(--bg-card)] p-3.5"
      >
        <div class="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-divider)] pb-2">
          <div class="min-w-0">
            <h4 class="truncate text-[11px] font-bold uppercase tracking-wider text-[var(--accent-color)]">
              {{ i18n.t().analytics.editWidget }}
            </h4>
            <p class="truncate font-mono text-[9px] text-[var(--text-muted)]">
              {{ allowedSizesText() }}
            </p>
          </div>
          <button
            type="button"
            data-testid="widget-flip-close"
            (click)="commitAndClose()"
            [title]="i18n.t().analytics.flipToView"
            class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="close" [size]="14" />
          </button>
        </div>

        <div class="my-2 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
          <app-floating-input
            [label]="i18n.t().analytics.widgetTitleLabel"
            [value]="draftTitle()"
            (valueChange)="draftTitle.set($event)"
          />

          <app-floating-input
            [label]="i18n.t().analytics.widgetDescLabel"
            [value]="draftDescription()"
            (valueChange)="draftDescription.set($event)"
          />

          @if (spec().usesTimeRange) {
            <label class="block space-y-1">
              <span class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().analytics.widgetRangeLabel }}
              </span>
              <select
                [value]="draftTimeRange()"
                (change)="draftTimeRange.set($any($event.target).value)"
                class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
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
          }

          @if (widget().chartType === 'heatmap' || widget().chartType === 'bar' || widget().chartType === 'kpi') {
            <label class="block space-y-1">
              <span class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().habits.title }}
              </span>
              <select
                [value]="draftEntityId()"
                (change)="draftEntityId.set($any($event.target).value)"
                class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="">{{ i18n.t().analytics.rangeAll }}</option>
                @for (h of habits(); track h.habit.id) {
                  <option [value]="h.habit.id">{{ h.habit.name }}</option>
                }
              </select>
            </label>
          }

          @if (widget().chartType === 'area') {
            <label class="block space-y-1">
              <span class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().states.title }}
              </span>
              <select
                [value]="draftEntityId()"
                (change)="draftEntityId.set($any($event.target).value)"
                class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                @for (s of states(); track s.state.id) {
                  <option [value]="s.state.id">{{ s.state.name }}</option>
                }
              </select>
            </label>
          }

          @if (widget().chartType === 'goal-card') {
            <label class="block space-y-1">
              <span class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().goals.title }}
              </span>
              <select
                [value]="draftEntityId()"
                (change)="draftEntityId.set($any($event.target).value)"
                class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                @for (g of goals(); track g.goal.id) {
                  <option [value]="g.goal.id">{{ g.goal.title }}</option>
                }
              </select>
            </label>
          }

          @if (isGroupType()) {
            <div class="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2">
              <div class="flex items-center justify-between text-[10px]">
                <span class="font-semibold uppercase text-[var(--text-muted)]">
                  {{ i18n.t().analytics.groupMembersLabel }}
                </span>
                <span class="font-mono font-bold text-[var(--accent-color)]">
                  {{ draftGroupMembers().length }}
                </span>
              </div>

              <app-segmented-tabs
                size="sm"
                [tabs]="groupTabs()"
                [activeId]="draftGroupTab()"
                (selectTab)="draftGroupTab.set($any($event))"
              />

              <div class="max-h-28 space-y-0.5 overflow-y-auto pr-1">
                @if (draftGroupTab() === 'habit') {
                  @for (h of habits(); track h.habit.id) {
                    <label class="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-[11px] hover:bg-[var(--bg-elevated)]">
                      <input
                        type="checkbox"
                        [checked]="isMemberSelected('habit', h.habit.id)"
                        (change)="toggleMember('habit', h.habit.id)"
                        class="accent-[var(--accent-color)]"
                      />
                      <span class="truncate text-[var(--text-primary)]">{{ h.habit.name }}</span>
                    </label>
                  }
                } @else if (draftGroupTab() === 'state') {
                  @for (s of states(); track s.state.id) {
                    <label class="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-[11px] hover:bg-[var(--bg-elevated)]">
                      <input
                        type="checkbox"
                        [checked]="isMemberSelected('state', s.state.id)"
                        (change)="toggleMember('state', s.state.id)"
                        class="accent-[var(--accent-color)]"
                      />
                      <span class="truncate text-[var(--text-primary)]">{{ s.state.name }}</span>
                    </label>
                  }
                } @else {
                  @for (g of goals(); track g.goal.id) {
                    <label class="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-[11px] hover:bg-[var(--bg-elevated)]">
                      <input
                        type="checkbox"
                        [checked]="isMemberSelected('goal', g.goal.id)"
                        (change)="toggleMember('goal', g.goal.id)"
                        class="accent-[var(--accent-color)]"
                      />
                      <span class="truncate text-[var(--text-primary)]">{{ g.goal.title }}</span>
                    </label>
                  }
                }
              </div>
            </div>
          }
        </div>

        <div class="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-divider)] pt-2">
          <app-hold-button
            testId="widget-confirm-delete"
            [label]="i18n.t().analytics.deleteWidget"
            [holdingLabel]="i18n.t().analytics.deleteWidget"
            (confirmed)="deleteWidget.emit(widget().id)"
          />
          <button
            type="button"
            data-testid="widget-flip-save"
            (click)="commitAndClose()"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider"
          >
            {{ i18n.t().goals.save }}
          </button>
        </div>
      </article>
    </div>
  `,
})
export class AnalyticsWidgetCardComponent {
  readonly i18n = inject(I18nService);
  protected readonly Math = Math;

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

  // Estado borrador de la cara trasera
  readonly draftTitle = signal('');
  readonly draftDescription = signal('');
  readonly draftTimeRange = signal<AnalyticsTimeRange>('30d');
  readonly draftEntityId = signal('');
  readonly draftGroupMembers = signal<AnalyticsGroupMember[]>([]);
  readonly draftGroupTab = signal<GroupTab>('habit');

  readonly spec = computed(() => getWidgetSpec(this.widget().chartType));
  readonly allowedSizesText = computed(() => formatAllowedSizesHint(this.widget().chartType));
  readonly canResizeE = computed(() => canResizeAxis(this.widget().chartType, 'e'));
  readonly canResizeS = computed(() => canResizeAxis(this.widget().chartType, 's'));
  readonly canResizeSE = computed(() => canResizeAxis(this.widget().chartType, 'se'));
  readonly isGroupType = computed(
    () => this.widget().chartType === 'group-summary' || this.widget().chartType === 'group-actions',
  );
  readonly isCompactCell = computed(() => this.colSpan() < 2 || this.rowSpan() < 2);

  readonly groupTabs = computed((): SegmentedTabItem[] => [
    { id: 'habit', label: this.i18n.t().habits.title },
    { id: 'state', label: this.i18n.t().states.title },
    { id: 'goal', label: this.i18n.t().goals.title },
  ]);

  readonly isInteracting = computed(() => this.isActiveDrag() || this.isActiveResize());
  readonly isMediumOrLarge = computed(() => this.colSpan() >= 3 || this.rowSpan() >= 2);
  readonly isLarge = computed(() => this.colSpan() >= 4 || this.rowSpan() >= 2);

  constructor() {
    effect(() => {
      if (this.isFlipped()) {
        const w = this.widget();
        this.draftTitle.set(w.title);
        this.draftDescription.set(w.description ?? '');
        this.draftTimeRange.set(w.timeRange);
        this.draftEntityId.set(w.entityId ?? '');
        this.draftGroupMembers.set([...(w.groupMembers ?? [])]);
        this.draftGroupTab.set('habit');
      }
    });
  }

  /**
   * Construye la configuracion actualizada desde el formulario trasero.
   * Permite guardar automaticamente al girar de edicion a visualizacion.
   */
  buildUpdatedConfig(): AnalyticsWidgetConfig {
    const w = this.widget();
    const cleanTitle = this.draftTitle().trim() || w.title || 'Widget';
    const cleanDesc = this.draftDescription().trim();

    return {
      ...w,
      title: cleanTitle,
      description: cleanDesc || undefined,
      timeRange: this.draftTimeRange(),
      entityId: this.draftEntityId() || undefined,
      groupMembers: this.isGroupType() ? this.draftGroupMembers() : w.groupMembers,
    };
  }

  /**
   * Funcion auxiliar que guarda automaticamente y solicita volver a la cara visual.
   */
  commitAndClose(): void {
    this.commitFlipClose.emit(this.buildUpdatedConfig());
  }

  isMemberSelected(entityType: GroupTab, entityId: string): boolean {
    return this.draftGroupMembers().some(
      (m) => m.entityType === entityType && m.entityId === entityId,
    );
  }

  toggleMember(entityType: GroupTab, entityId: string): void {
    this.draftGroupMembers.update((list) => {
      const exists = list.some((m) => m.entityType === entityType && m.entityId === entityId);
      if (exists) {
        return list.filter((m) => !(m.entityType === entityType && m.entityId === entityId));
      }
      return [...list, { entityType, entityId }];
    });
  }

  onHeaderPointerDown(event: PointerEvent): void {
    if (this.isFlipped()) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, select, input, option')) {
      return;
    }
    this.startMove.emit({ id: this.widget().id, event });
  }

  emitResize(event: PointerEvent, axis: ResizeAxis): void {
    if (this.isFlipped()) {
      return;
    }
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

  readonly selectedGoal = computed((): GoalWithProgress | null => {
    const list = this.goals();
    const targetId = this.widget().entityId;
    if (targetId) {
      return list.find((g) => g.goal.id === targetId) ?? list[0] ?? null;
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
