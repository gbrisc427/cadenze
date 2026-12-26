import {
  Component,
  ElementRef,
  HostListener,
  OnInit,
  QueryList,
  ViewChild,
  ViewChildren,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import {
  DEFAULT_ANALYTICS_DASHBOARD_CONFIG,
  type AnalyticsDashboardConfig,
  type AnalyticsGlobalFilter,
  type AnalyticsOverviewResult,
  type AnalyticsTimeRange,
  type AnalyticsWidgetChartType,
  type AnalyticsWidgetConfig,
  type AnalyticsWidgetEntityType,
  type GoalStatus,
  type GoalWithProgress,
  type HabitDayItem,
  type RelationshipGraphResult,
  type StateDayItem,
  type TodoChecklistItem,
} from '@cadenze/shared';
import { ANALYTICS_GATEWAY } from '../../core/gateways/analytics.gateway';
import { GOAL_GATEWAY } from '../../core/gateways/goal.gateway';
import { HABIT_GATEWAY } from '../../core/gateways/habit.gateway';
import { STATE_GATEWAY } from '../../core/gateways/state.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { VaultStoreService } from '../../core/services/vault-store.service';
import { FilterSelectComponent, type FilterSelectOption } from '../../shared/ui/filter-select.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import {
  GRID_COLUMNS,
  GRID_GAP,
  GRID_ROW_HEIGHT,
  ensureWidgetPositions,
  placeAndResolveCollisions,
  snapAllowedWidgetSize,
  type GridRect,
  type PlacedAnalyticsWidget,
  type ResizeAxis,
} from './analytics-grid.helper';
import { AnalyticsWidgetCardComponent } from './analytics-widget-card.component';
import { AnalyticsWidgetEditModalComponent } from './analytics-widget-edit-modal.component';
import {
  getAllowedSizesForChart,
  getDefaultSizeForChart,
  shouldEditWidgetInModal,
} from './analytics-widget-specs';
import { RelationshipGraphComponent } from './relationship-graph.component';
import { WidgetGalleryPanelComponent } from './widget-gallery-panel.component';

type AnalyticsTab = 'overview' | 'graph';

interface ActiveGridInteraction {
  mode: 'move' | 'resize';
  id: string;
  axis?: ResizeAxis;
  startX: number;
  startY: number;
  origin: GridRect;
  current: GridRect;
  colStep: number;
  rowStep: number;
}

interface GalleryDragState {
  chartType: AnalyticsWidgetChartType;
  label: string;
  sizeLabel: string;
  clientX: number;
  clientY: number;
  rect: GridRect | null;
}

const FALLBACK_ANALYTICS_DASHBOARD: AnalyticsDashboardConfig = {
  globalFilter: '30d',
  widgets: [
    {
      id: 'default-rings',
      title: 'Pulso',
      chartType: 'rings',
      entityType: 'overview',
      colStart: 1,
      rowStart: 1,
      colSpan: 2,
      rowSpan: 1,
      timeRange: '30d',
      order: 0,
    },
    {
      id: 'default-bars',
      title: 'Actividad',
      chartType: 'bar',
      entityType: 'habit',
      colStart: 3,
      rowStart: 1,
      colSpan: 2,
      rowSpan: 1,
      timeRange: '30d',
      order: 1,
    },
    {
      id: 'default-goals',
      title: 'Metas',
      chartType: 'stacked-bar',
      entityType: 'goal',
      colStart: 5,
      rowStart: 1,
      colSpan: 2,
      rowSpan: 1,
      timeRange: 'all',
      order: 2,
    },
    {
      id: 'default-heatmap',
      title: 'Heatmap',
      chartType: 'heatmap',
      entityType: 'habit',
      colStart: 1,
      rowStart: 2,
      colSpan: 4,
      rowSpan: 1,
      timeRange: '365d',
      order: 3,
    },
    {
      id: 'default-area',
      title: 'Evolución',
      chartType: 'area',
      entityType: 'state',
      colStart: 5,
      rowStart: 2,
      colSpan: 2,
      rowSpan: 2,
      timeRange: '30d',
      order: 4,
    },
  ],
};

function cloneDefaultDashboard(): AnalyticsDashboardConfig {
  const source =
    DEFAULT_ANALYTICS_DASHBOARD_CONFIG &&
    Array.isArray(DEFAULT_ANALYTICS_DASHBOARD_CONFIG.widgets) &&
    DEFAULT_ANALYTICS_DASHBOARD_CONFIG.widgets.length > 0
      ? DEFAULT_ANALYTICS_DASHBOARD_CONFIG
      : FALLBACK_ANALYTICS_DASHBOARD;
  return {
    globalFilter: source.globalFilter ?? '30d',
    widgets: source.widgets.map((w) => ({ ...w })),
  };
}

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [
    AnalyticsWidgetCardComponent,
    AnalyticsWidgetEditModalComponent,
    FilterSelectComponent,
    LineIconComponent,
    RelationshipGraphComponent,
    SegmentedTabsComponent,
    WidgetGalleryPanelComponent,
  ],
  host: { class: 'flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-sidebar)]' },
  template: `
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-[var(--bg-sidebar)] px-5">
      <div class="w-44 shrink-0">
        <app-segmented-tabs
          [tabs]="analyticsTabs()"
          [activeId]="activeTab()"
          size="sm"
          (selectTab)="onSelectTab($event)"
        />
      </div>

      <div class="flex items-center gap-2">
        @if (activeTab() === 'overview') {
          <app-filter-select
            [label]="i18n.t().ui.filterRangeLabel"
            [value]="dashboardConfig().globalFilter"
            [options]="globalFilterOptions()"
            testId="analytics-global-filter"
            (valueChange)="onGlobalFilterChange($any($event))"
          />

          <button
            type="button"
            data-testid="analytics-add-widget"
            (click)="toggleGallery()"
            [style.background-color]="galleryOpen() ? 'var(--bg-elevated)' : 'var(--accent-color)'"
            [style.color]="galleryOpen() ? 'var(--accent-color)' : '#FFFFFF'"
            class="flex cursor-pointer items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-transform active:scale-95"
            [class.border-[var(--accent-color)]]="galleryOpen()"
          >
            <app-line-icon name="plus" [size]="14" [strokeWidth]="2.8" />
            <span>Widget</span>
          </button>
        }

        <button
          type="button"
          (click)="loadAll()"
          [title]="i18n.t().analytics.refresh"
          [attr.aria-label]="i18n.t().analytics.refresh"
          class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
        >
          <app-line-icon name="refresh" [size]="15" [spin]="loading()" />
        </button>
      </div>
    </header>

    @if (errorMessage()) {
      <div class="mx-4 mt-3 rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs text-[var(--text-primary)]">
        {{ errorMessage() }}
      </div>
    }

    @if (activeTab() === 'graph') {
      <div class="flex min-h-0 flex-1 overflow-hidden rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)]">
        <app-relationship-graph [graph]="graph()" />
      </div>
    } @else {
      <div class="flex min-h-0 flex-1 overflow-hidden">
        <div
          #gridScrollArea
          [class.rounded-tr-2xl]="galleryOpen()"
          [class.border-r]="galleryOpen()"
          class="flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-5"
        >
          @if (displayedWidgets().length === 0 && !galleryDrag()?.rect) {
            <div
              data-testid="analytics-empty-state"
              class="mx-auto flex max-w-md flex-col items-center justify-center gap-3 rounded-2xl border-[1.5px] border-dashed border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-12 text-center"
            >
              <p class="text-xs text-[var(--text-muted)]">
                {{ i18n.language() === 'en' ? 'No widgets on this dashboard yet.' : 'Todavía no hay widgets en este panel.' }}
              </p>
              <button
                type="button"
                data-testid="analytics-empty-add-widget"
                (click)="galleryOpen.set(true)"
                style="background-color: var(--accent-color); color: var(--bg-primary)"
                class="flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-transform active:scale-95"
              >
                <app-line-icon name="plus" [size]="14" [strokeWidth]="2.8" />
                <span>{{ i18n.t().analytics.addWidget }}</span>
              </button>
            </div>
          } @else {
            <div
              #bentoGrid
              data-testid="analytics-bento-grid"
              class="relative mx-auto grid max-w-7xl grid-cols-6 gap-4"
              [style.grid-auto-rows.px]="gridRowHeight"
            >
              @if (interaction(); as inter) {
                @if (inter.mode === 'move') {
                  <div
                    data-testid="widget-drop-ghost"
                    [style.grid-column]="inter.current.colStart + ' / span ' + inter.current.colSpan"
                    [style.grid-row]="inter.current.rowStart + ' / span ' + inter.current.rowSpan"
                    class="pointer-events-none rounded-2xl border-2 border-dashed border-[var(--accent-color)] bg-[var(--accent-color)]/10"
                  ></div>
                }
              }

              @if (galleryDrag()?.rect; as gRect) {
                <div
                  data-testid="widget-drop-ghost"
                  [style.grid-column]="gRect.colStart + ' / span ' + gRect.colSpan"
                  [style.grid-row]="gRect.rowStart + ' / span ' + gRect.rowSpan"
                  class="pointer-events-none rounded-2xl border-2 border-dashed border-[var(--accent-color)] bg-[var(--accent-color)]/12"
                ></div>
              }

              @for (widget of displayedWidgets(); track widget.id) {
                <app-analytics-widget-card
                  [widget]="widget"
                  [overview]="overview()"
                  [habits]="overview()?.habits ?? []"
                  [states]="overview()?.states ?? []"
                  [habitDays]="habitDays()"
                  [stateDays]="stateDays()"
                  [goals]="goals()"
                  [globalFilter]="dashboardConfig().globalFilter"
                  [colStart]="widget.colStart"
                  [rowStart]="widget.rowStart"
                  [colSpan]="widget.colSpan"
                  [rowSpan]="widget.rowSpan"
                  [isActiveDrag]="interaction()?.mode === 'move' && interaction()?.id === widget.id"
                  [isActiveResize]="interaction()?.mode === 'resize' && interaction()?.id === widget.id"
                  [activeAxis]="interaction()?.id === widget.id ? (interaction()?.axis ?? null) : null"
                  [isFlipped]="flippedWidgetId() === widget.id"
                  (requestFlip)="onRequestFlipWidget($event)"
                  (commitFlipClose)="onCommitFlipClose($event)"
                  (deleteWidget)="onDeleteWidget($event)"
                  (rangeChange)="onWidgetRangeChange($event)"
                  (todoItemsChange)="onTodoItemsChange($event)"
                  (toggleHabitBoolean)="onToggleHabitBoolean($event)"
                  (changeHabitValue)="onChangeHabitValue($event)"
                  (logStateValue)="onLogStateValue($event)"
                  (toggleGoalMilestone)="onToggleGoalMilestone($event)"
                  (transitionGoal)="onTransitionGoal($event)"
                  (startMove)="onStartMove($event)"
                  (startResize)="onStartResize($event)"
                />
              }
            </div>
          }
        </div>

        <app-widget-gallery-panel
          [open]="galleryOpen()"
          (startDragCreate)="onStartGalleryDrag($event)"
          (quickAdd)="onQuickAddWidget($event)"
          (close)="galleryOpen.set(false)"
        />
      </div>
    }

    @if (galleryDrag(); as drag) {
      <div
        class="pointer-events-none fixed z-50 w-44 -translate-x-1/2 -translate-y-1/2 rounded-xl border-[1.5px] border-[var(--accent-color)] bg-[var(--bg-card)]/95 px-3 py-2 shadow-2xl"
        [style.left.px]="drag.clientX"
        [style.top.px]="drag.clientY"
      >
        <p class="truncate text-xs font-bold text-[var(--text-primary)]">{{ drag.label }}</p>
        <p class="font-mono text-[10px] text-[var(--accent-color)]">{{ drag.sizeLabel }}</p>
      </div>
    }

    @if (modalEditWidget(); as editingWidget) {
      <app-analytics-widget-edit-modal
        [widget]="editingWidget"
        [habits]="overview()?.habits ?? []"
        [states]="overview()?.states ?? []"
        [goals]="goals()"
        (commitClose)="onCommitModalClose($event)"
        (deleteWidget)="onDeleteWidget($event)"
      />
    }
  `,
})
export class AnalyticsComponent implements OnInit {
  @ViewChild('bentoGrid') private bentoGridRef?: ElementRef<HTMLElement>;
  @ViewChild('gridScrollArea') private gridScrollAreaRef?: ElementRef<HTMLElement>;
  @ViewChild(AnalyticsWidgetEditModalComponent) private editModal?: AnalyticsWidgetEditModalComponent;
  @ViewChildren(AnalyticsWidgetCardComponent)
  private widgetCards?: QueryList<AnalyticsWidgetCardComponent>;

  private readonly analyticsGateway = inject(ANALYTICS_GATEWAY);
  private readonly habitGateway = inject(HABIT_GATEWAY, { optional: true });
  private readonly stateGateway = inject(STATE_GATEWAY, { optional: true });
  private readonly goalGateway = inject(GOAL_GATEWAY, { optional: true });
  private readonly userConfigStore = inject(UserConfigStoreService);
  private readonly vaultStore = inject(VaultStoreService);
  readonly shortcuts = inject(KeyboardShortcutsService);
  readonly i18n = inject(I18nService);

  readonly gridRowHeight = GRID_ROW_HEIGHT;
  readonly activeTab = signal<AnalyticsTab>('overview');
  readonly overview = signal<AnalyticsOverviewResult | null>(null);
  readonly habitDays = signal<HabitDayItem[]>([]);
  readonly stateDays = signal<StateDayItem[]>([]);
  readonly goals = signal<GoalWithProgress[]>([]);
  readonly graph = signal<RelationshipGraphResult>({ nodes: [], edges: [] });
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly galleryOpen = signal(false);
  readonly flippedWidgetId = signal<string | null>(null);
  readonly modalEditWidgetId = signal<string | null>(null);
  readonly interaction = signal<ActiveGridInteraction | null>(null);
  readonly galleryDrag = signal<GalleryDragState | null>(null);

  readonly modalEditWidget = computed(() => {
    const id = this.modalEditWidgetId();
    return id ? (this.placedWidgets().find((w) => w.id === id) ?? null) : null;
  });

  private readonly localDashboard = signal<AnalyticsDashboardConfig>(cloneDefaultDashboard());
  private lastInspectorTick = this.shortcuts.toggleRightInspectorTick();

  readonly dashboardConfig = computed(() => {
    const persisted = this.userConfigStore.config()?.analyticsDashboard;
    if (persisted && persisted.globalFilter && Array.isArray(persisted.widgets)) {
      return persisted;
    }
    return this.localDashboard() ?? cloneDefaultDashboard();
  });

  readonly placedWidgets = computed((): PlacedAnalyticsWidget[] =>
    ensureWidgetPositions(this.dashboardConfig().widgets ?? []),
  );

  readonly displayedWidgets = computed((): PlacedAnalyticsWidget[] => {
    const base = this.placedWidgets();
    const inter = this.interaction();
    if (inter) {
      return placeAndResolveCollisions(base, inter.id, inter.current);
    }

    const gDrag = this.galleryDrag();
    if (gDrag?.rect) {
      const ghostId = '__gallery_drop_ghost__';
      const ghostWidget: PlacedAnalyticsWidget = {
        id: ghostId,
        title: gDrag.label,
        chartType: gDrag.chartType,
        entityType: 'overview',
        colStart: gDrag.rect.colStart,
        rowStart: gDrag.rect.rowStart,
        colSpan: gDrag.rect.colSpan,
        rowSpan: gDrag.rect.rowSpan,
        timeRange: '30d',
        order: base.length,
      };
      return placeAndResolveCollisions([...base, ghostWidget], ghostId, gDrag.rect).filter(
        (w) => w.id !== ghostId,
      );
    }

    return base;
  });

  readonly analyticsTabs = computed((): SegmentedTabItem[] => [
    { id: 'overview', label: this.i18n.t().ui.tabOverview },
    { id: 'graph', label: this.i18n.t().analytics.tabGraphShort },
  ]);

  readonly globalFilterOptions = computed((): FilterSelectOption[] => {
    const t = this.i18n.t().analytics;
    return [
      { value: '1d', label: t.range1d },
      { value: '7d', label: t.range7d },
      { value: '30d', label: t.range30d },
      { value: '90d', label: t.range90d },
      { value: '180d', label: t.range180d },
      { value: '365d', label: t.range365d },
      { value: 'all', label: t.rangeAll },
      { value: 'custom', label: t.rangeCustom },
    ];
  });

  constructor() {
    effect(() => {
      const tick = this.shortcuts.toggleRightInspectorTick();
      if (tick !== this.lastInspectorTick) {
        this.lastInspectorTick = tick;
        this.toggleGallery();
      }
    });
  }

  onSelectTab(id: string): void {
    if (id === 'overview' || id === 'graph') {
      if (id === 'graph') {
        void this.flushAndCloseFlippedWidget();
      }
      this.activeTab.set(id);
    }
  }

  toggleGallery(): void {
    this.galleryOpen.update((open) => !open);
  }

  async ngOnInit(): Promise<void> {
    if (!this.userConfigStore.config() && this.vaultStore.hasVault()) {
      try {
        await this.userConfigStore.load();
      } catch (err) {
        this.errorMessage.set(err instanceof Error ? err.message : String(err));
      }
    }
    const persisted = this.userConfigStore.config()?.analyticsDashboard;
    if (persisted && persisted.globalFilter && Array.isArray(persisted.widgets)) {
      this.localDashboard.set({
        globalFilter: persisted.globalFilter,
        widgets: persisted.widgets.map((w) => ({ ...w })),
      });
    }
    await this.loadAll();
  }

  async loadAll(): Promise<void> {
    this.loading.set(true);
    try {
      this.errorMessage.set(null);
      const todayKey = this.getTodayKey();
      const [overview, graph, habitRes, stateRes, goalRes] = await Promise.all([
        this.analyticsGateway.getOverview(),
        this.analyticsGateway.getGraph(),
        this.habitGateway ? this.habitGateway.getDayLogs({ date: todayKey }) : Promise.resolve(null),
        this.stateGateway ? this.stateGateway.getDayLogs({ date: todayKey }) : Promise.resolve(null),
        this.goalGateway ? this.goalGateway.list() : Promise.resolve(null),
      ]);
      this.overview.set(overview);
      this.graph.set(graph);
      if (habitRes) this.habitDays.set(habitRes.items);
      if (stateRes) this.stateDays.set(stateRes.items);
      if (goalRes) this.goals.set(goalRes);
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.loading.set(false);
    }
  }

  // ---------- Giro 3D / Modal de edicion unico con guardado automatico ----------
  async onRequestFlipWidget(id: string): Promise<void> {
    if (this.modalEditWidgetId() === id || this.flippedWidgetId() === id) {
      await this.flushAndCloseFlippedWidget();
      return;
    }
    if (this.modalEditWidgetId() || this.flippedWidgetId()) {
      await this.flushAndCloseFlippedWidget();
    }
    const target = this.placedWidgets().find((w) => w.id === id);
    if (target && shouldEditWidgetInModal(target)) {
      this.modalEditWidgetId.set(id);
      return;
    }
    this.flippedWidgetId.set(id);
  }

  async onCommitFlipClose(updated: AnalyticsWidgetConfig): Promise<void> {
    if (this.flippedWidgetId() === updated.id) {
      this.flippedWidgetId.set(null);
    }
    await this.onSaveWidget(updated);
  }

  async onCommitModalClose(updated: AnalyticsWidgetConfig): Promise<void> {
    if (this.modalEditWidgetId() === updated.id) {
      this.modalEditWidgetId.set(null);
    }
    await this.onSaveWidget(updated);
  }

  /**
   * Funcion auxiliar que guarda automaticamente los cambios del editor activo
   * (tarjeta girada o modal) antes de cerrarlo.
   */
  async flushAndCloseFlippedWidget(): Promise<void> {
    const modalId = this.modalEditWidgetId();
    if (modalId) {
      if (this.editModal) {
        this.editModal.commitAndClose();
      } else {
        this.modalEditWidgetId.set(null);
      }
    }

    const activeId = this.flippedWidgetId();
    if (!activeId) return;

    const card = this.widgetCards?.find((c) => c.widget().id === activeId);
    this.flippedWidgetId.set(null);
    if (card) {
      const updated = card.buildUpdatedConfig();
      await this.onSaveWidget(updated);
    }
  }

  @HostListener('window:keydown.escape')
  onEscapeKey(): void {
    if (this.modalEditWidgetId()) {
      this.editModal?.commitAndClose();
      return;
    }
    if (this.flippedWidgetId()) {
      void this.flushAndCloseFlippedWidget();
    }
  }

  // ---------- Creacion desde galeria (arrastre o clic +) ----------
  private widgetLabelFor(chartType: AnalyticsWidgetChartType): string {
    const t = this.i18n.t().analytics;
    const labels: Record<AnalyticsWidgetChartType, string> = {
      todo: t.chartTodo,
      rings: t.chartRings,
      kpi: t.chartKpi,
      bar: t.chartBar,
      heatmap: t.chartHeatmap,
      area: t.chartArea,
      'stacked-bar': t.chartStacked,
      'goal-card': t.chartGoalCard,
      'habit-card': t.chartHabitCard,
      'state-card': t.chartStateCard,
      'group-summary': t.chartGroupSummary,
      'group-actions': t.chartGroupActions,
    };
    return labels[chartType];
  }

  private createPresetWidget(
    chartType: AnalyticsWidgetChartType,
    pos?: { colStart: number; rowStart: number },
  ): AnalyticsWidgetConfig {
    const defSize = getDefaultSizeForChart(chartType);
    let entityType: AnalyticsWidgetEntityType = 'overview';
    let entityId: string | undefined;

    if (chartType === 'area' || chartType === 'state-card') {
      entityType = 'state';
      entityId = this.overview()?.states[0]?.state.id;
    } else if (chartType === 'goal-card') {
      entityType = 'goal';
      entityId = this.goals()[0]?.goal.id;
    } else if (chartType === 'stacked-bar') {
      entityType = 'goal';
    } else if (chartType === 'bar') {
      const discrete = this.overview()?.habits.find((h) => h.habit.modality === 'DISCRETE');
      if (discrete) {
        entityType = 'habit';
        entityId = discrete.habit.id;
      } else {
        entityType = 'state';
        entityId = this.overview()?.states[0]?.state.id;
      }
    } else if (chartType === 'heatmap' || chartType === 'habit-card') {
      entityType = 'habit';
      entityId = this.overview()?.habits[0]?.habit.id;
    }

    return {
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: this.widgetLabelFor(chartType),
      chartType,
      entityType,
      entityId,
      colStart: pos?.colStart,
      rowStart: pos?.rowStart,
      colSpan: defSize.colSpan,
      rowSpan: defSize.rowSpan,
      timeRange: '30d',
      order: this.placedWidgets().length,
      todoItems: chartType === 'todo' ? [] : undefined,
      groupMembers:
        chartType === 'group-summary' || chartType === 'group-actions' ? [] : undefined,
      kpiMetric: chartType === 'kpi' ? 'completed_days' : undefined,
    };
  }

  async onQuickAddWidget(chartType: AnalyticsWidgetChartType): Promise<void> {
    await this.flushAndCloseFlippedWidget();
    const widget = this.createPresetWidget(chartType);
    await this.onSaveWidget(widget);
  }

  onStartGalleryDrag(payload: { chartType: AnalyticsWidgetChartType; event: PointerEvent }): void {
    payload.event.preventDefault();
    const defSize = getDefaultSizeForChart(payload.chartType);
    this.galleryDrag.set({
      chartType: payload.chartType,
      label: this.widgetLabelFor(payload.chartType),
      sizeLabel: `${defSize.colSpan}×${defSize.rowSpan}`,
      clientX: payload.event.clientX,
      clientY: payload.event.clientY,
      rect: this.computeDropRect(payload.event.clientX, payload.event.clientY, defSize),
    });
  }

  private computeDropRect(
    clientX: number,
    clientY: number,
    size: { colSpan: number; rowSpan: number },
  ): GridRect | null {
    const areaEl = this.gridScrollAreaRef?.nativeElement;
    if (!areaEl) return null;
    const areaRect = areaEl.getBoundingClientRect();
    if (
      clientX < areaRect.left ||
      clientX > areaRect.right ||
      clientY < areaRect.top ||
      clientY > areaRect.bottom
    ) {
      return null;
    }

    const gridEl = this.bentoGridRef?.nativeElement;
    if (!gridEl) {
      return { colStart: 1, rowStart: 1, colSpan: size.colSpan, rowSpan: size.rowSpan };
    }

    const gridRect = gridEl.getBoundingClientRect();
    const colStep = (gridRect.width + GRID_GAP) / GRID_COLUMNS;
    const rowStep = GRID_ROW_HEIGHT + GRID_GAP;
    const maxColStart = Math.max(1, GRID_COLUMNS - size.colSpan + 1);
    const colStart = Math.max(
      1,
      Math.min(maxColStart, Math.floor((clientX - gridRect.left) / colStep) + 1),
    );
    const rowStart = Math.max(1, Math.floor((clientY - gridRect.top) / rowStep) + 1);

    return { colStart, rowStart, colSpan: size.colSpan, rowSpan: size.rowSpan };
  }

  // ---------- CRUD y acciones ----------
  async onGlobalFilterChange(next: AnalyticsGlobalFilter): Promise<void> {
    await this.persistDashboard({
      ...this.dashboardConfig(),
      globalFilter: next,
    });
  }

  async onSaveWidget(widget: AnalyticsWidgetConfig): Promise<void> {
    const current = this.placedWidgets();
    const exists = current.some((w) => w.id === widget.id);
    const nextList = exists
      ? current.map((w) => (w.id === widget.id ? { ...w, ...widget } : w))
      : [...current, { ...widget, order: current.length }];

    const normalized = ensureWidgetPositions(nextList);
    await this.persistDashboard({
      ...this.dashboardConfig(),
      widgets: normalized,
    });
  }

  async onDeleteWidget(id: string): Promise<void> {
    if (this.flippedWidgetId() === id) {
      this.flippedWidgetId.set(null);
    }
    if (this.modalEditWidgetId() === id) {
      this.modalEditWidgetId.set(null);
    }
    const current = this.placedWidgets();
    const widgets = current
      .filter((w) => w.id !== id)
      .map((w, idx) => ({ ...w, order: idx }));
    await this.persistDashboard({ ...this.dashboardConfig(), widgets });
  }

  async onWidgetRangeChange(event: { id: string; timeRange: AnalyticsTimeRange }): Promise<void> {
    const current = this.dashboardConfig();
    const widgets = current.widgets.map((w) =>
      w.id === event.id ? { ...w, timeRange: event.timeRange } : w,
    );
    await this.persistDashboard({ ...current, widgets });
  }

  async onTodoItemsChange(event: { id: string; items: TodoChecklistItem[] }): Promise<void> {
    const current = this.dashboardConfig();
    const widgets = current.widgets.map((w) =>
      w.id === event.id ? { ...w, todoItems: event.items } : w,
    );
    await this.persistDashboard({ ...current, widgets });
  }

  async onToggleHabitBoolean(event: { habitId: string; completed: boolean }): Promise<void> {
    if (!this.habitGateway) return;
    await this.habitGateway.logDay({
      habitId: event.habitId,
      date: this.getTodayKey(),
      completed: event.completed,
    });
    await this.loadAll();
  }

  async onChangeHabitValue(event: { habitId: string; value: number }): Promise<void> {
    if (!this.habitGateway) return;
    await this.habitGateway.logDay({
      habitId: event.habitId,
      date: this.getTodayKey(),
      value: event.value,
    });
    await this.loadAll();
  }

  async onLogStateValue(event: { stateId: string; value: number | null }): Promise<void> {
    if (!this.stateGateway) return;
    await this.stateGateway.logDay({
      stateId: event.stateId,
      date: this.getTodayKey(),
      value: event.value,
    });
    await this.loadAll();
  }

  async onToggleGoalMilestone(event: {
    goalId: string;
    milestoneId: string;
    completed: boolean;
  }): Promise<void> {
    if (!this.goalGateway) return;
    await this.goalGateway.toggleMilestone(event);
    await this.loadAll();
  }

  async onTransitionGoal(event: { id: string; nextStatus: GoalStatus }): Promise<void> {
    if (!this.goalGateway) return;
    await this.goalGateway.transitionStatus(event);
    await this.loadAll();
  }

  private getTodayKey(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  async onResizeWidget(event: { id: string; colSpan: number; rowSpan: number; axis?: ResizeAxis }): Promise<void> {
    const base = this.placedWidgets();
    const target = base.find((w) => w.id === event.id);
    if (!target) return;

    const maxColSpan = GRID_COLUMNS - target.colStart + 1;
    const snapped = snapAllowedWidgetSize(
      event.colSpan,
      event.rowSpan,
      event.axis ?? 'se',
      target.colSpan,
      target.rowSpan,
      maxColSpan,
      getAllowedSizesForChart(target.chartType),
    );

    const resolved = placeAndResolveCollisions(base, target.id, {
      colStart: target.colStart,
      rowStart: target.rowStart,
      colSpan: snapped.colSpan,
      rowSpan: snapped.rowSpan,
    });
    await this.persistDashboard({
      ...this.dashboardConfig(),
      widgets: resolved,
    });
  }

  async onMoveWidget(event: { id: string; colStart: number; rowStart: number }): Promise<void> {
    const base = this.placedWidgets();
    const target = base.find((w) => w.id === event.id);
    if (!target) return;

    const resolved = placeAndResolveCollisions(base, target.id, {
      colStart: event.colStart,
      rowStart: event.rowStart,
      colSpan: target.colSpan,
      rowSpan: target.rowSpan,
    });
    await this.persistDashboard({
      ...this.dashboardConfig(),
      widgets: resolved,
    });
  }

  onStartMove(payload: { id: string; event: PointerEvent }): void {
    const target = this.placedWidgets().find((w) => w.id === payload.id);
    if (!target) return;

    payload.event.preventDefault();
    const colStep = this.measureColStep();
    const origin: GridRect = {
      colStart: target.colStart,
      rowStart: target.rowStart,
      colSpan: target.colSpan,
      rowSpan: target.rowSpan,
    };

    this.interaction.set({
      mode: 'move',
      id: target.id,
      startX: payload.event.clientX,
      startY: payload.event.clientY,
      origin,
      current: { ...origin },
      colStep,
      rowStep: GRID_ROW_HEIGHT + GRID_GAP,
    });
  }

  onStartResize(payload: { id: string; axis: ResizeAxis; event: PointerEvent }): void {
    const target = this.placedWidgets().find((w) => w.id === payload.id);
    if (!target) return;

    const colStep = this.measureColStep();
    const origin: GridRect = {
      colStart: target.colStart,
      rowStart: target.rowStart,
      colSpan: target.colSpan,
      rowSpan: target.rowSpan,
    };

    this.interaction.set({
      mode: 'resize',
      id: target.id,
      axis: payload.axis,
      startX: payload.event.clientX,
      startY: payload.event.clientY,
      origin,
      current: { ...origin },
      colStep,
      rowStep: GRID_ROW_HEIGHT + GRID_GAP,
    });
  }

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(event: PointerEvent): void {
    const gDrag = this.galleryDrag();
    if (gDrag) {
      const defSize = getDefaultSizeForChart(gDrag.chartType);
      this.galleryDrag.set({
        ...gDrag,
        clientX: event.clientX,
        clientY: event.clientY,
        rect: this.computeDropRect(event.clientX, event.clientY, defSize),
      });
      return;
    }

    const inter = this.interaction();
    if (!inter) return;

    const dx = event.clientX - inter.startX;
    const dy = event.clientY - inter.startY;
    const dCols = Math.round(dx / inter.colStep);
    const dRows = Math.round(dy / inter.rowStep);

    if (inter.mode === 'move') {
      const maxColStart = Math.max(1, GRID_COLUMNS - inter.origin.colSpan + 1);
      const nextColStart = Math.max(1, Math.min(maxColStart, inter.origin.colStart + dCols));
      const nextRowStart = Math.max(1, inter.origin.rowStart + dRows);
      if (nextColStart === inter.current.colStart && nextRowStart === inter.current.rowStart) {
        return;
      }
      this.interaction.set({
        ...inter,
        current: { ...inter.current, colStart: nextColStart, rowStart: nextRowStart },
      });
      return;
    }

    const axis = inter.axis ?? 'se';
    const maxColSpan = GRID_COLUMNS - inter.origin.colStart + 1;
    const targetCol = axis === 's' ? inter.origin.colSpan : Math.max(1, Math.min(maxColSpan, inter.origin.colSpan + dCols));
    const targetRow = axis === 'e' ? inter.origin.rowSpan : Math.max(1, Math.min(6, inter.origin.rowSpan + dRows));

    const targetWidget = this.placedWidgets().find((w) => w.id === inter.id);
    const allowed = targetWidget ? getAllowedSizesForChart(targetWidget.chartType) : undefined;
    const snapped = snapAllowedWidgetSize(
      targetCol,
      targetRow,
      axis,
      inter.origin.colSpan,
      inter.origin.rowSpan,
      maxColSpan,
      allowed,
    );

    if (snapped.colSpan === inter.current.colSpan && snapped.rowSpan === inter.current.rowSpan) {
      return;
    }

    this.interaction.set({
      ...inter,
      current: { ...inter.current, colSpan: snapped.colSpan, rowSpan: snapped.rowSpan },
    });
  }

  @HostListener('window:pointerup')
  onWindowPointerUp(): void {
    const gDrag = this.galleryDrag();
    if (gDrag) {
      this.galleryDrag.set(null);
      if (gDrag.rect) {
        const created = this.createPresetWidget(gDrag.chartType, {
          colStart: gDrag.rect.colStart,
          rowStart: gDrag.rect.rowStart,
        });
        const placedNew: PlacedAnalyticsWidget = {
          ...created,
          colStart: gDrag.rect.colStart,
          rowStart: gDrag.rect.rowStart,
        };
        const resolved = placeAndResolveCollisions(
          [...this.placedWidgets(), placedNew],
          placedNew.id,
          gDrag.rect,
        );
        void this.persistDashboard({
          ...this.dashboardConfig(),
          widgets: resolved,
        });
      }
      return;
    }

    const inter = this.interaction();
    if (!inter) return;

    const changed =
      inter.current.colStart !== inter.origin.colStart ||
      inter.current.rowStart !== inter.origin.rowStart ||
      inter.current.colSpan !== inter.origin.colSpan ||
      inter.current.rowSpan !== inter.origin.rowSpan;

    const resolved = changed ? this.displayedWidgets() : null;
    this.interaction.set(null);

    if (resolved) {
      void this.persistDashboard({
        ...this.dashboardConfig(),
        widgets: resolved,
      });
    }
  }

  private measureColStep(): number {
    const width = this.bentoGridRef?.nativeElement.getBoundingClientRect().width ?? 0;
    return width > 0 ? (width + GRID_GAP) / GRID_COLUMNS : 180;
  }

  private sanitizeDashboard(next: AnalyticsDashboardConfig): AnalyticsDashboardConfig {
    const widgets: AnalyticsWidgetConfig[] = next.widgets.map((w, idx) => {
      const clean: AnalyticsWidgetConfig = {
        id: w.id,
        title: w.title.trim().slice(0, 80) || 'Widget',
        chartType: w.chartType,
        entityType: w.entityType,
        colSpan: Math.max(1, Math.min(6, Math.round(w.colSpan))),
        rowSpan: Math.max(1, Math.min(6, Math.round(w.rowSpan))),
        timeRange: w.timeRange,
        order: Math.max(0, Math.round(Number.isFinite(w.order) ? w.order : idx)),
      };
      if (w.description && w.description.trim()) {
        clean.description = w.description.trim().slice(0, 240);
      }
      if (w.entityId) {
        clean.entityId = w.entityId;
      }
      if (typeof w.colStart === 'number' && Number.isFinite(w.colStart)) {
        clean.colStart = Math.max(1, Math.min(6, Math.round(w.colStart)));
      }
      if (typeof w.rowStart === 'number' && Number.isFinite(w.rowStart)) {
        clean.rowStart = Math.max(1, Math.min(50, Math.round(w.rowStart)));
      }
      if (Array.isArray(w.todoItems) && w.todoItems.length > 0) {
        clean.todoItems = w.todoItems.map((item) => ({
          id: item.id,
          text: item.text.trim().slice(0, 160),
          createdAt: item.createdAt,
        }));
      }
      if (Array.isArray(w.groupMembers) && w.groupMembers.length > 0) {
        clean.groupMembers = w.groupMembers.map((m) => ({
          entityType: m.entityType,
          entityId: m.entityId,
        }));
      }
      if (w.kpiMetric) {
        clean.kpiMetric = w.kpiMetric;
      }
      return clean;
    });

    return {
      globalFilter: next.globalFilter,
      widgets,
    };
  }

  private async persistDashboard(next: AnalyticsDashboardConfig): Promise<void> {
    const sanitized = this.sanitizeDashboard(next);
    this.localDashboard.set(sanitized);
    if (this.vaultStore.hasVault()) {
      try {
        this.errorMessage.set(null);
        await this.userConfigStore.update({ analyticsDashboard: sanitized });
      } catch (err) {
        this.errorMessage.set(err instanceof Error ? err.message : String(err));
      }
    }
  }
}
