import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import type {
  AnalyticsGroupMember,
  AnalyticsTimeRange,
  AnalyticsWidgetChartType,
  AnalyticsWidgetConfig,
  AnalyticsWidgetEntityType,
  GoalWithProgress,
  HabitAnalyticsSummary,
  StateAnalyticsSeries,
  TodoChecklistItem,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { FloatingInputComponent } from '../../shared/ui/floating-input.component';
import { HoldButtonComponent } from '../../shared/ui/hold-button.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import {
  formatAllowedSizesHint,
  getAllowedSizesForChart,
  getDefaultSizeForChart,
  getWidgetSpec,
} from './analytics-widget-specs';

type GroupTab = 'habit' | 'state' | 'goal';

@Component({
  selector: 'app-analytics-widget-modal',
  standalone: true,
  imports: [FloatingInputComponent, HoldButtonComponent, LineIconComponent, SegmentedTabsComponent],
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

        <form novalidate (submit)="onSubmit($event)" class="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <app-floating-input
            [label]="i18n.t().analytics.widgetTitleLabel"
            [value]="title()"
            (valueChange)="title.set($event)"
          />

          <app-floating-input
            [label]="i18n.t().analytics.widgetDescLabel"
            [value]="description()"
            (valueChange)="description.set($event)"
          />

          <div class="grid gap-3" [class.grid-cols-2]="usesTimeRange()" [class.grid-cols-1]="!usesTimeRange()">
            <label class="block space-y-1">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().analytics.widgetChartLabel }}
              </span>
              <select
                [value]="chartType()"
                (change)="onChartTypeChange($any($event.target).value)"
                class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="todo">{{ i18n.t().analytics.chartTodo }}</option>
                <option value="rings">{{ i18n.t().analytics.chartRings }}</option>
                <option value="kpi">{{ i18n.t().analytics.chartKpi }}</option>
                <option value="bar">{{ i18n.t().analytics.chartBar }}</option>
                <option value="heatmap">{{ i18n.t().analytics.chartHeatmap }}</option>
                <option value="area">{{ i18n.t().analytics.chartArea }}</option>
                <option value="stacked-bar">{{ i18n.t().analytics.chartStacked }}</option>
                <option value="goal-card">{{ i18n.t().analytics.chartGoalCard }}</option>
                <option value="group-summary">{{ i18n.t().analytics.chartGroupSummary }}</option>
                <option value="group-actions">{{ i18n.t().analytics.chartGroupActions }}</option>
              </select>
            </label>

            @if (usesTimeRange()) {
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
            }
          </div>

          <p class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 font-mono text-[10px] text-[var(--text-muted)]">
            {{ i18n.t().analytics.allowedSizesLabel }}:
            <span class="text-[var(--accent-color)]">{{ allowedSizesText() }}</span>
          </p>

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

          @if (chartType() === 'goal-card') {
            <label class="block space-y-1">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().goals.title }}
              </span>
              <select
                [value]="entityId()"
                (change)="entityId.set($any($event.target).value)"
                class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                @for (g of goals(); track g.goal.id) {
                  <option [value]="g.goal.id">{{ g.goal.title }}</option>
                }
              </select>
            </label>
          }

          @if (isGroupType()) {
            <div class="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ i18n.t().analytics.groupMembersLabel }}
                </span>
                <span class="font-mono text-[10px] font-semibold text-[var(--accent-color)]">
                  {{ groupMembers().length }} {{ i18n.t().analytics.groupSelectedCount }}
                </span>
              </div>

              <app-segmented-tabs
                size="sm"
                [tabs]="groupTabs()"
                [activeId]="groupTab()"
                (selectTab)="groupTab.set($any($event))"
              />

              <div class="max-h-40 space-y-1 overflow-y-auto pr-1">
                @if (groupTab() === 'habit') {
                  @for (h of habits(); track h.habit.id) {
                    <label class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-[var(--bg-elevated)]">
                      <input
                        type="checkbox"
                        [checked]="isMemberSelected('habit', h.habit.id)"
                        (change)="toggleMember('habit', h.habit.id)"
                        class="accent-[var(--accent-color)]"
                      />
                      <span class="truncate text-[var(--text-primary)]">{{ h.habit.name }}</span>
                    </label>
                  }
                } @else if (groupTab() === 'state') {
                  @for (s of states(); track s.state.id) {
                    <label class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-[var(--bg-elevated)]">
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
                    <label class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-[var(--bg-elevated)]">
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
  readonly goals = input<ReadonlyArray<GoalWithProgress>>([]);

  readonly saveWidget = output<AnalyticsWidgetConfig>();
  readonly deleteWidget = output<string>();
  readonly cancel = output<void>();

  readonly title = signal('');
  readonly description = signal('');
  readonly chartType = signal<AnalyticsWidgetChartType>('bar');
  readonly entityType = signal<AnalyticsWidgetEntityType>('habit');
  readonly entityId = signal<string>('');
  readonly colSpan = signal<number>(2);
  readonly rowSpan = signal<number>(2);
  readonly timeRange = signal<AnalyticsTimeRange>('30d');
  readonly todoItems = signal<TodoChecklistItem[]>([]);
  readonly groupMembers = signal<AnalyticsGroupMember[]>([]);
  readonly groupTab = signal<GroupTab>('habit');

  readonly usesTimeRange = computed(() => getWidgetSpec(this.chartType()).usesTimeRange);
  readonly isGroupType = computed(
    () => this.chartType() === 'group-summary' || this.chartType() === 'group-actions',
  );
  readonly allowedSizesText = computed(() => formatAllowedSizesHint(this.chartType()));

  readonly groupTabs = computed((): SegmentedTabItem[] => [
    { id: 'habit', label: this.i18n.t().habits.title },
    { id: 'state', label: this.i18n.t().states.title },
    { id: 'goal', label: this.i18n.t().goals.title },
  ]);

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
      this.todoItems.set([...(w.todoItems ?? [])]);
      this.groupMembers.set([...(w.groupMembers ?? [])]);
      return;
    }

    this.title.set('Widget');
    this.entityId.set(this.habits()[0]?.habit.id ?? '');
  }

  onChartTypeChange(next: AnalyticsWidgetChartType): void {
    this.chartType.set(next);
    const allowed = getAllowedSizesForChart(next);
    const validCurrent = allowed.some(
      (s) => s.colSpan === this.colSpan() && s.rowSpan === this.rowSpan(),
    );
    if (!this.initialWidget() || !validCurrent) {
      const def = getDefaultSizeForChart(next);
      this.colSpan.set(def.colSpan);
      this.rowSpan.set(def.rowSpan);
    }

    if (next === 'area') {
      this.entityType.set('state');
      this.entityId.set(this.states()[0]?.state.id ?? '');
    } else if (next === 'goal-card') {
      this.entityType.set('goal');
      this.entityId.set(this.goals()[0]?.goal.id ?? '');
    } else if (next === 'stacked-bar') {
      this.entityType.set('goal');
      this.entityId.set('');
    } else if (next === 'rings' || next === 'todo' || next === 'group-summary' || next === 'group-actions') {
      this.entityType.set('overview');
      this.entityId.set('');
    } else {
      this.entityType.set('habit');
      this.entityId.set(this.habits()[0]?.habit.id ?? '');
    }
  }

  isMemberSelected(entityType: GroupTab, entityId: string): boolean {
    return this.groupMembers().some(
      (m) => m.entityType === entityType && m.entityId === entityId,
    );
  }

  toggleMember(entityType: GroupTab, entityId: string): void {
    this.groupMembers.update((list) => {
      const exists = list.some((m) => m.entityType === entityType && m.entityId === entityId);
      if (exists) {
        return list.filter((m) => !(m.entityType === entityType && m.entityId === entityId));
      }
      return [...list, { entityType, entityId }];
    });
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const existing = this.initialWidget();
    const cleanTitle = this.title().trim() || this.i18n.t().analytics.widgetTitleLabel;
    const cleanDesc = this.description().trim();

    this.saveWidget.emit({
      id: existing?.id ?? `w-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: cleanTitle,
      description: cleanDesc || undefined,
      chartType: this.chartType(),
      entityType: this.entityType(),
      entityId: this.entityId() || undefined,
      colStart: existing?.colStart,
      rowStart: existing?.rowStart,
      colSpan: this.colSpan(),
      rowSpan: this.rowSpan(),
      timeRange: this.timeRange(),
      order: existing?.order ?? 0,
      todoItems: this.todoItems(),
      groupMembers: this.groupMembers(),
    });
  }
}
