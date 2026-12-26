import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import type {
  AnalyticsGroupMember,
  AnalyticsKpiMetric,
  AnalyticsTimeRange,
  AnalyticsWidgetConfig,
  AnalyticsWidgetEntityType,
  GoalWithProgress,
  HabitAnalyticsSummary,
  StateAnalyticsSeries,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { FloatingInputComponent } from '../../shared/ui/floating-input.component';
import { HoldButtonComponent } from '../../shared/ui/hold-button.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { formatAllowedSizesHint, getWidgetSpec } from './analytics-widget-specs';

type GroupTab = 'habit' | 'state' | 'goal';

interface MetricOption {
  value: AnalyticsKpiMetric;
  label: string;
}

/**
 * Formulario de edición reutilizable para widgets de /analytics.
 * Se monta tanto en la cara trasera del giro 3D (`mode="card"`) como
 * dentro del modal para KPIs y widgets compactos 1×1 / 2×1 (`mode="modal"`).
 */
@Component({
  selector: 'app-analytics-widget-edit-form',
  standalone: true,
  imports: [FloatingInputComponent, HoldButtonComponent, LineIconComponent, SegmentedTabsComponent],
  host: { class: 'flex min-h-0 flex-1 flex-col justify-between overflow-hidden' },
  template: `
    <div class="flex shrink-0 items-center justify-between gap-1.5 border-b border-[var(--border-divider)] pb-1.5">
      <div class="min-w-0 flex-1">
        <h4
          [class]="mode() === 'modal'
            ? 'truncate text-xs font-bold uppercase tracking-wider text-[var(--accent-color)]'
            : 'truncate text-[10px] font-bold uppercase tracking-wider text-[var(--accent-color)]'"
        >
          {{ i18n.t().analytics.editWidget }}
        </h4>
        @if (mode() === 'modal') {
          <p class="truncate font-mono text-[10px] text-[var(--text-muted)]">
            {{ allowedSizesText() }}
          </p>
        } @else if (!compactCell()) {
          <p class="hidden truncate font-mono text-[9px] text-[var(--text-muted)] @[200px]:block">
            {{ allowedSizesText() }}
          </p>
        }
      </div>
      <button
        type="button"
        data-testid="widget-flip-close"
        (click)="commitAndClose()"
        [title]="i18n.t().analytics.flipToView"
        [class]="mode() === 'modal'
          ? 'flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
          : 'flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'"
      >
        <app-line-icon name="close" [size]="mode() === 'modal' ? 14 : 12" />
      </button>
    </div>

    <div
      [class]="mode() === 'modal'
        ? 'mt-1 mb-2 max-h-[65vh] min-h-0 flex-1 space-y-4 overflow-y-auto pt-4 pb-2 pr-0.5'
        : 'mt-1 mb-1.5 min-h-0 flex-1 space-y-3.5 overflow-y-auto pt-3.5 pb-1 pr-0.5'"
    >
      <app-floating-input
        [label]="i18n.t().analytics.widgetTitleLabel"
        [value]="draftTitle()"
        (valueChange)="draftTitle.set($event)"
      />

      @if (mode() === 'modal' || !compactCell() || widget().chartType === 'kpi') {
        <app-floating-input
          [label]="i18n.t().analytics.widgetDescLabel"
          [value]="draftDescription()"
          (valueChange)="draftDescription.set($event)"
        />
      }

      @if (spec().usesTimeRange) {
        <label class="block space-y-1">
          <span class="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().analytics.widgetRangeLabel }}
          </span>
          <select
            [value]="draftTimeRange()"
            (change)="draftTimeRange.set($any($event.target).value)"
            [class]="selectClass()"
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

      <!-- Selector de Origen y Metrica para KPI -->
      @if (widget().chartType === 'kpi') {
        <label class="block space-y-1">
          <span class="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().analytics.kpiSourceLabel }}
          </span>
          <select
            [value]="draftEntityType()"
            (change)="onDraftSourceChange($any($event.target).value)"
            [class]="selectClass()"
          >
            <option value="overview">{{ i18n.t().analytics.kpiSourceGlobal }}</option>
            <option value="habit">{{ i18n.t().habits.title }}</option>
            <option value="state">{{ i18n.t().states.title }}</option>
            <option value="goal">{{ i18n.t().goals.title }}</option>
          </select>
        </label>

        <label class="block space-y-1">
          <span class="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().analytics.kpiMetricLabel }}
          </span>
          <select
            [value]="draftKpiMetric()"
            (change)="draftKpiMetric.set($any($event.target).value)"
            [class]="selectClass()"
          >
            @for (opt of kpiMetricOptions(); track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>
        </label>

        @if (draftEntityType() !== 'overview') {
          <label class="block space-y-1">
            <select
              [value]="draftEntityId()"
              (change)="draftEntityId.set($any($event.target).value)"
              [class]="selectClass()"
            >
              @if (draftEntityType() === 'habit') {
                @for (h of habits(); track h.habit.id) {
                  <option [value]="h.habit.id">{{ h.habit.name }}</option>
                }
              } @else if (draftEntityType() === 'state') {
                @for (s of states(); track s.state.id) {
                  <option [value]="s.state.id">{{ s.state.name }}</option>
                }
              } @else {
                @for (g of goals(); track g.goal.id) {
                  <option [value]="g.goal.id">{{ g.goal.title }}</option>
                }
              }
            </select>
          </label>
        }
      }

      <!-- Origen y entidad para Barras / Area (solo habitos de cantidad o estados) -->
      @if (widget().chartType === 'bar' || widget().chartType === 'area') {
        <label class="block space-y-1">
          <span class="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().analytics.kpiSourceLabel }}
          </span>
          <select
            [value]="draftEntityType()"
            (change)="onDraftSourceChange($any($event.target).value)"
            [class]="selectClass()"
          >
            <option value="habit">{{ i18n.t().habits.discreteOption }}</option>
            <option value="state">{{ i18n.t().states.title }}</option>
          </select>
        </label>

        <select
          [value]="draftEntityId()"
          (change)="draftEntityId.set($any($event.target).value)"
          [class]="selectClass()"
        >
          @if (draftEntityType() === 'state') {
            @for (s of states(); track s.state.id) {
              <option [value]="s.state.id">{{ s.state.name }}</option>
            }
          } @else {
            @for (h of discreteHabits(); track h.habit.id) {
              <option [value]="h.habit.id">{{ h.habit.name }}</option>
            }
          }
        </select>
      }

      <!-- Origen y entidad para Heatmap (todos los habitos o estados) -->
      @if (widget().chartType === 'heatmap') {
        <label class="block space-y-1">
          <span class="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().analytics.kpiSourceLabel }}
          </span>
          <select
            [value]="draftEntityType()"
            (change)="onDraftSourceChange($any($event.target).value)"
            [class]="selectClass()"
          >
            <option value="habit">{{ i18n.t().habits.title }}</option>
            <option value="state">{{ i18n.t().states.title }}</option>
          </select>
        </label>

        <select
          [value]="draftEntityId()"
          (change)="draftEntityId.set($any($event.target).value)"
          [class]="selectClass()"
        >
          @if (draftEntityType() === 'state') {
            @for (s of states(); track s.state.id) {
              <option [value]="s.state.id">{{ s.state.name }}</option>
            }
          } @else {
            @for (h of habits(); track h.habit.id) {
              <option [value]="h.habit.id">{{ h.habit.name }}</option>
            }
          }
        </select>
      }

      @if (widget().chartType === 'goal-card') {
        <select
          [value]="draftEntityId()"
          (change)="draftEntityId.set($any($event.target).value)"
          [class]="selectClass()"
        >
          @for (g of goals(); track g.goal.id) {
            <option [value]="g.goal.id">{{ g.goal.title }}</option>
          }
        </select>
      }

      @if (widget().chartType === 'habit-card') {
        <select
          [value]="draftEntityId()"
          (change)="draftEntityId.set($any($event.target).value)"
          [class]="selectClass()"
        >
          @for (h of habits(); track h.habit.id) {
            <option [value]="h.habit.id">{{ h.habit.name }}</option>
          }
        </select>
      }

      @if (widget().chartType === 'state-card') {
        <select
          [value]="draftEntityId()"
          (change)="draftEntityId.set($any($event.target).value)"
          [class]="selectClass()"
        >
          @for (s of states(); track s.state.id) {
            <option [value]="s.state.id">{{ s.state.name }}</option>
          }
        </select>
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

          <div class="max-h-24 space-y-0.5 overflow-y-auto pr-1">
            @if (draftGroupTab() === 'habit') {
              @for (h of habits(); track h.habit.id) {
                <label class="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-[11px] hover:bg-[var(--bg-elevated)]">
                  <input type="checkbox" [checked]="isMemberSelected('habit', h.habit.id)" (change)="toggleMember('habit', h.habit.id)" class="accent-[var(--accent-color)]" />
                  <span class="truncate text-[var(--text-primary)]">{{ h.habit.name }}</span>
                </label>
              }
            } @else if (draftGroupTab() === 'state') {
              @for (s of states(); track s.state.id) {
                <label class="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-[11px] hover:bg-[var(--bg-elevated)]">
                  <input type="checkbox" [checked]="isMemberSelected('state', s.state.id)" (change)="toggleMember('state', s.state.id)" class="accent-[var(--accent-color)]" />
                  <span class="truncate text-[var(--text-primary)]">{{ s.state.name }}</span>
                </label>
              }
            } @else {
              @for (g of goals(); track g.goal.id) {
                <label class="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-[11px] hover:bg-[var(--bg-elevated)]">
                  <input type="checkbox" [checked]="isMemberSelected('goal', g.goal.id)" (change)="toggleMember('goal', g.goal.id)" class="accent-[var(--accent-color)]" />
                  <span class="truncate text-[var(--text-primary)]">{{ g.goal.title }}</span>
                </label>
              }
            }
          </div>
        </div>
      }
    </div>

    <div class="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-divider)] pt-2">
      @if (mode() === 'modal') {
        <app-hold-button
          testId="widget-confirm-delete"
          [compact]="false"
          [label]="i18n.t().analytics.deleteWidget"
          [holdingLabel]="i18n.language() === 'en' ? 'Deleting...' : 'Borrando...'"
          (confirmed)="deleteWidget.emit(widget().id)"
        />
        <button
          type="button"
          data-testid="widget-flip-save"
          [title]="i18n.t().goals.save"
          (click)="commitAndClose()"
          style="background-color: var(--accent-color); color: var(--bg-primary)"
          class="shrink-0 cursor-pointer rounded-xl px-4 py-2 text-[11px] font-bold uppercase tracking-wider"
        >
          {{ i18n.t().goals.save }}
        </button>
      } @else {
        <app-hold-button
          testId="widget-confirm-delete"
          [compact]="true"
          [label]="i18n.t().analytics.deleteWidget"
          [shortLabel]="i18n.language() === 'en' ? 'Delete' : 'Borrar'"
          iconLabel="✕"
          [holdingLabel]="i18n.language() === 'en' ? 'Deleting...' : 'Borrando...'"
          (confirmed)="deleteWidget.emit(widget().id)"
        />
        <button
          type="button"
          data-testid="widget-flip-save"
          [title]="i18n.t().goals.save"
          (click)="commitAndClose()"
          style="background-color: var(--accent-color); color: var(--bg-primary)"
          class="shrink-0 cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-wider @[275px]:px-2.5 @[275px]:py-1.5"
        >
          <span class="hidden @[185px]:inline">{{ i18n.t().goals.save }}</span>
          <span class="@[185px]:hidden">✓</span>
        </button>
      }
    </div>
  `,
})
export class AnalyticsWidgetEditFormComponent {
  readonly i18n = inject(I18nService);

  readonly widget = input.required<AnalyticsWidgetConfig>();
  readonly habits = input<ReadonlyArray<HabitAnalyticsSummary>>([]);
  readonly states = input<ReadonlyArray<StateAnalyticsSeries>>([]);
  readonly goals = input<ReadonlyArray<GoalWithProgress>>([]);
  readonly active = input<boolean>(false);
  readonly mode = input<'card' | 'modal'>('card');
  readonly compactCell = input<boolean>(false);

  readonly commitClose = output<AnalyticsWidgetConfig>();
  readonly deleteWidget = output<string>();

  readonly draftTitle = signal('');
  readonly draftDescription = signal('');
  readonly draftTimeRange = signal<AnalyticsTimeRange>('30d');
  readonly draftEntityType = signal<AnalyticsWidgetEntityType>('overview');
  readonly draftEntityId = signal('');
  readonly draftKpiMetric = signal<AnalyticsKpiMetric>('completed_days');
  readonly draftGroupMembers = signal<AnalyticsGroupMember[]>([]);
  readonly draftGroupTab = signal<GroupTab>('habit');

  readonly spec = computed(() => getWidgetSpec(this.widget().chartType));
  readonly allowedSizesText = computed(() => formatAllowedSizesHint(this.widget().chartType));
  readonly isGroupType = computed(
    () => this.widget().chartType === 'group-summary' || this.widget().chartType === 'group-actions',
  );
  readonly selectClass = computed(() =>
    this.mode() === 'modal'
      ? 'w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]'
      : 'w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1 text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]',
  );

  readonly discreteHabits = computed(() =>
    this.habits().filter((h) => h.habit.modality === 'DISCRETE'),
  );

  readonly groupTabs = computed((): SegmentedTabItem[] => [
    { id: 'habit', label: this.i18n.t().habits.title },
    { id: 'state', label: this.i18n.t().states.title },
    { id: 'goal', label: this.i18n.t().goals.title },
  ]);

  readonly kpiMetricOptions = computed((): MetricOption[] => {
    const t = this.i18n.t().analytics;
    const src = this.draftEntityType();
    if (src === 'habit') {
      return [
        { value: 'current_streak', label: t.kpiCurrentStreak },
        { value: 'max_streak', label: t.kpiMaxStreak },
        { value: 'consistency_rate', label: t.kpiConsistencyRate },
        { value: 'completed_days', label: t.kpiCompletedDays },
        { value: 'total_volume', label: t.kpiTotalVolume },
      ];
    }
    if (src === 'state') {
      return [
        { value: 'state_average', label: t.kpiStateAverage },
        { value: 'state_min', label: t.kpiStateMin },
        { value: 'state_max', label: t.kpiStateMax },
        { value: 'state_coverage', label: t.kpiStateCoverage },
      ];
    }
    if (src === 'goal') {
      return [
        { value: 'goal_progress', label: t.kpiGoalProgress },
        { value: 'goal_days_left', label: t.kpiGoalDaysLeft },
      ];
    }
    return [
      { value: 'completed_days', label: t.kpiCompletedDays },
      { value: 'current_streak', label: t.kpiCurrentStreak },
      { value: 'consistency_rate', label: t.kpiConsistencyRate },
      { value: 'goals_avg_progress', label: t.kpiGoalsAvgProgress },
    ];
  });

  constructor() {
    effect(() => {
      const isActive = this.active();
      const w = this.widget();
      if (isActive) {
        this.draftTitle.set(w.title);
        this.draftDescription.set(w.description ?? '');
        this.draftTimeRange.set(w.timeRange);
        this.draftEntityType.set(w.entityType);
        this.draftEntityId.set(w.entityId ?? '');
        this.draftKpiMetric.set(w.kpiMetric ?? 'completed_days');
        this.draftGroupMembers.set([...(w.groupMembers ?? [])]);
        this.draftGroupTab.set('habit');
      }
    });
  }

  onDraftSourceChange(next: AnalyticsWidgetEntityType): void {
    this.draftEntityType.set(next);
    if (next === 'habit') {
      const list =
        this.widget().chartType === 'bar' || this.widget().chartType === 'area'
          ? this.discreteHabits()
          : this.habits();
      this.draftEntityId.set(list[0]?.habit.id ?? '');
      if (this.widget().chartType === 'kpi') this.draftKpiMetric.set('current_streak');
    } else if (next === 'state') {
      this.draftEntityId.set(this.states()[0]?.state.id ?? '');
      if (this.widget().chartType === 'kpi') this.draftKpiMetric.set('state_average');
    } else if (next === 'goal') {
      this.draftEntityId.set(this.goals()[0]?.goal.id ?? '');
      if (this.widget().chartType === 'kpi') this.draftKpiMetric.set('goal_progress');
    } else {
      this.draftEntityId.set('');
      if (this.widget().chartType === 'kpi') this.draftKpiMetric.set('completed_days');
    }
  }

  buildUpdatedConfig(): AnalyticsWidgetConfig {
    const w = this.widget();
    const cleanTitle = this.draftTitle().trim() || w.title || 'Widget';
    const cleanDesc = this.draftDescription().trim();

    return {
      ...w,
      title: cleanTitle,
      description: cleanDesc || undefined,
      timeRange: this.draftTimeRange(),
      entityType: this.draftEntityType(),
      entityId: this.draftEntityId() || undefined,
      kpiMetric: w.chartType === 'kpi' ? this.draftKpiMetric() : w.kpiMetric,
      groupMembers: this.isGroupType() ? this.draftGroupMembers() : w.groupMembers,
    };
  }

  commitAndClose(): void {
    this.commitClose.emit(this.buildUpdatedConfig());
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
}
