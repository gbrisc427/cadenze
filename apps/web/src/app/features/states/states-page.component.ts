import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import {
  formatLocalDateKey,
  type StateAnalyticsSeries,
  type StateChartRange,
  type StateDayItem,
  type StateDefinition,
  type StateGlobalChartFilter,
  type StateSortMode,
} from '@cadenze/shared';
import { ANALYTICS_GATEWAY } from '../../core/gateways/analytics.gateway';
import { STATE_GATEWAY } from '../../core/gateways/state.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { DatePickerComponent } from '../../shared/ui/date-picker.component';
import { FilterSelectComponent, type FilterSelectOption } from '../../shared/ui/filter-select.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { PointerReorderController, mergeVisibleOrder } from '../../shared/ui/pointer-reorder.helper';
import { RollingNumberComponent } from '../../shared/ui/rolling-number.component';
import { StateCardComponent } from './state-card.component';
import { StateDeleteModalComponent } from './state-delete-modal.component';
import { StateFormModalComponent, type StateFormPayload } from './state-form-modal.component';
import {
  computeStatePeriodCoverage,
  computeStatePeriodStats,
  filterStatePointsForPeriod,
  resolveEffectiveStateChartRange,
  sortStateItems,
} from './states-chart.helper';

@Component({
  selector: 'app-states-page',
  standalone: true,
  imports: [
    DatePickerComponent,
    FilterSelectComponent,
    LiquidCreateComponent,
    RollingNumberComponent,
    StateCardComponent,
    StateDeleteModalComponent,
    StateFormModalComponent,
  ],
  host: { class: 'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-transparent' },
  template: `
    <!-- Studio Header: active states + logged today + archived + global range filter + calendar -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-transparent px-5">
      <div class="flex min-w-0 items-center gap-3">
        <!-- Active states count -->
        <span class="glass-control inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 font-mono text-[11px]">
          <strong class="font-bold text-[var(--text-primary)]"><app-rolling-number [value]="items().length" /></strong>
          @if (i18n.language() === 'en') {
            <span class="font-semibold text-[var(--accent-color)]">{{ i18n.t().states.activeWord }}</span>
            <span class="text-[var(--text-muted)]">{{ i18n.t().states.activeStatesWord }}</span>
          } @else {
            <span class="text-[var(--text-muted)]">{{ i18n.t().states.activeStatesWord }}</span>
            <span class="font-semibold text-[var(--accent-color)]">{{ i18n.t().states.activeWord }}</span>
          }
        </span>

        <!-- Logged today indicator -->
        <span class="glass-control inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 font-mono text-[11px] text-[var(--text-muted)]">
          <span>{{ i18n.t().states.recordedToday }}</span>
          <strong class="inline-flex items-baseline text-[var(--accent-color)]"><app-rolling-number [value]="loggedTodayCount()" />/<app-rolling-number [value]="items().length" /></strong>
        </span>

        @if (archivedStates().length > 0) {
          <button
            type="button"
            (click)="showArchived.set(!showArchived())"
            class="glass-control h-8 shrink-0 cursor-pointer rounded-lg px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
            [class.border-[var(--accent-color)]]="showArchived()"
            [class.text-[var(--accent-color)]]="showArchived()"
          >
            {{ i18n.t().states.archivedLabel }} ({{ archivedStates().length }})
          </button>
        }
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <!-- Sort dropdown (highest coverage / lowest coverage / custom) -->
        <app-filter-select
          [label]="i18n.t().ui.filterSortLabel"
          [value]="sortMode()"
          [options]="sortOptions()"
          testId="states-sort-select"
          (valueChange)="onSortModeChange($event)"
        />

        <!-- Global chart range filter (same dynamic as /habits) -->
        <app-filter-select
          [label]="i18n.t().ui.filterRangeLabel"
          [value]="globalChartFilter()"
          [options]="chartRangeOptions()"
          testId="states-global-chart-filter"
          (valueChange)="onGlobalChartFilterChange($event)"
        />

        <!-- Selector de fecha CADENZE -->
        <app-date-picker
          [value]="selectedDate()"
          [max]="todayDate"
          [showSteppers]="true"
          align="right"
          (valueChange)="onDateChange($event)"
        />
      </div>
    </header>

    <!-- Main body: NO collective summary card, 1 wider/taller card per row -->
    <div class="glass-canvas flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-6 pb-24">
      <div class="mx-auto max-w-6xl space-y-5">
        @if (errorMessage()) {
          <div class="glass-card rounded-xl px-4 py-2 text-xs text-[var(--text-primary)]">
            {{ errorMessage() }}
          </div>
        }

        @if (showArchived()) {
          @if (archivedStates().length === 0) {
            <div class="glass-card rounded-2xl p-10 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().states.empty }}
            </div>
          } @else {
            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (archived of archivedStates(); track archived.id) {
                <div class="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
                  <div class="min-w-0">
                    <p class="truncate text-sm font-semibold text-[var(--text-muted)]">{{ archived.name }}</p>
                    <p class="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      {{ archived.minScale }}–{{ archived.maxScale }}
                      @if (archived.unit) {
                        <span> {{ archived.unit }}</span>
                      }
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="onRestoreState(archived.id)"
                    class="glass-control cursor-pointer rounded-lg border-[var(--accent-color)]/60 px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--accent-color)] hover:bg-[var(--accent-color)] hover:text-[var(--bg-primary)]"
                  >
                    {{ i18n.t().states.restoreAction }}
                  </button>
                </div>
              }
            </div>
          }
        } @else {
          @if (displayedItems().length === 0) {
            <div class="glass-card rounded-2xl p-12 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().states.empty }}
            </div>
          } @else {
            <div #statesList class="space-y-5">
              @for (item of displayedItems(); track item.state.id) {
                <div
                  [attr.data-reorder-id]="item.state.id"
                  (pointerdown)="onCardPointerDown($event, item.state.id)"
                  class="cursor-grab active:cursor-grabbing"
                >
                  <app-state-card
                    [item]="item"
                    [series]="getStateSeries(item.state.id)"
                    [chartRange]="effectiveRangeFor(item.state)"
                    [selectedDate]="selectedDate()"
                    [todayDate]="todayDate"
                    [dragging]="reorder.draggingId() === item.state.id"
                    (changeValue)="onLogValue(item.state.id, $event)"
                    (selectDate)="onDateChange($event)"
                    (edit)="openEditModal(item.state)"
                    (remove)="pendingDeleteState.set(item.state)"
                  />
                </div>
              }
            </div>
          }
        }
      </div>
    </div>

    <!-- Creacion liquida inline -->
    <app-liquid-create
      [open]="createOpen()"
      [title]="i18n.t().states.newState"
      triggerTestId="state-add-btn"
      panelWidthClass="w-[340px] max-w-[calc(100vw-2rem)]"
      (openChange)="onCreateToggle($event)"
    >
      @if (createOpen()) {
        <app-state-form-modal
          [inline]="true"
          [saving]="formSaving()"
          [externalError]="formError()"
          (save)="onSaveState($event)"
          (cancel)="createOpen.set(false)"
        />
      }
    </app-liquid-create>

    @if (formModalOpen()) {
      <app-state-form-modal
        [state]="editingState()"
        [saving]="formSaving()"
        [externalError]="formError()"
        (save)="onSaveState($event)"
        (cancel)="closeFormModal()"
      />
    }

    @if (pendingDeleteState(); as target) {
      <app-state-delete-modal
        [state]="target"
        (archive)="onArchiveState(target.id)"
        (deleteForever)="onDeleteStateForever(target.id)"
        (cancel)="pendingDeleteState.set(null)"
      />
    }
  `,
})
export class StatesPageComponent implements OnInit, OnDestroy {
  @ViewChild('statesList') private statesListRef?: ElementRef<HTMLElement>;

  private readonly stateGateway = inject(STATE_GATEWAY);
  private readonly analyticsGateway = inject(ANALYTICS_GATEWAY);
  private readonly userConfigStore = inject(UserConfigStoreService);
  readonly i18n = inject(I18nService);
  private readonly sound = inject(SoundEffectsService);
  readonly reorder = new PointerReorderController();

  readonly todayDate = formatLocalDateKey(new Date());
  readonly selectedDate = signal(this.todayDate);

  readonly items = signal<StateDayItem[]>([]);
  readonly archivedStates = signal<StateDefinition[]>([]);
  readonly showArchived = signal(false);
  readonly seriesMap = signal<Map<string, StateAnalyticsSeries>>(new Map());
  readonly errorMessage = signal<string | null>(null);

  readonly createOpen = signal(false);
  readonly formModalOpen = signal(false);
  readonly formSaving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly editingState = signal<StateDefinition | null>(null);
  readonly pendingDeleteState = signal<StateDefinition | null>(null);

  readonly globalChartFilter = computed<StateGlobalChartFilter>(
    () => this.userConfigStore.config()?.statesChartFilter ?? 'MONTH',
  );

  readonly sortMode = computed<StateSortMode>(
    () => this.userConfigStore.config()?.statesSortMode ?? 'CUSTOM',
  );

  readonly customOrder = computed<string[]>(
    () => this.userConfigStore.config()?.statesCustomOrder ?? [],
  );

  readonly sortOptions = computed((): FilterSelectOption[] => {
    const t = this.i18n.t().habits;
    const st = this.i18n.t().states;
    return [
      { value: 'COVERAGE_DESC', label: t.sortCoverageDesc },
      { value: 'COVERAGE_ASC', label: t.sortCoverageAsc },
      { value: 'AVG_DESC', label: st.sortAvgDesc },
      { value: 'AVG_ASC', label: st.sortAvgAsc },
      { value: 'CUSTOM', label: t.sortCustom },
    ];
  });

  readonly chartRangeOptions = computed((): FilterSelectOption[] => {
    const t = this.i18n.t().states;
    return [
      { value: 'WEEK', label: t.rangeWeek },
      { value: 'MONTH', label: t.rangeMonth },
      { value: 'YEAR', label: t.rangeYear },
      { value: 'CUSTOM', label: t.rangeCustom },
    ];
  });

  readonly loggedTodayCount = computed(
    () => this.items().filter((i) => i.entry !== null && i.entry.value !== null).length,
  );

  readonly coverageById = computed(() => {
    const map = new Map<string, number>();
    const series = this.seriesMap();
    const refDate = this.selectedDate();
    for (const item of this.items()) {
      const cov = computeStatePeriodCoverage(
        series.get(item.state.id)?.points ?? [],
        this.effectiveRangeFor(item.state),
        refDate,
        this.todayDate,
      );
      map.set(item.state.id, cov);
    }
    return map;
  });

  readonly averageById = computed(() => {
    const map = new Map<string, number | null>();
    const series = this.seriesMap();
    const refDate = this.selectedDate();
    for (const item of this.items()) {
      const points = filterStatePointsForPeriod(
        series.get(item.state.id)?.points ?? [],
        this.effectiveRangeFor(item.state),
        refDate,
        this.todayDate,
      );
      const stats = computeStatePeriodStats(points, item.state.decimalPlaces ?? 0);
      map.set(item.state.id, stats.average);
    }
    return map;
  });

  readonly sortedItems = computed(() =>
    sortStateItems(
      this.items(),
      this.sortMode(),
      this.customOrder(),
      this.coverageById(),
      this.averageById(),
    ),
  );

  readonly displayedItems = computed(() => {
    const live = this.reorder.liveOrder();
    const base = this.sortedItems();
    if (!live) return base;
    const byId = new Map(base.map((item) => [item.state.id, item]));
    return live.map((id) => byId.get(id)).filter((item): item is StateDayItem => Boolean(item));
  });

  async ngOnInit(): Promise<void> {
    if (!this.userConfigStore.config()) {
      try {
        await this.userConfigStore.load();
      } catch {
        // Fallback to WEEK if config cannot be loaded
      }
    }
    await this.reloadAll();
  }

  ngOnDestroy(): void {
    this.reorder.destroy();
  }

  async onGlobalChartFilterChange(value: string): Promise<void> {
    if (value !== 'WEEK' && value !== 'MONTH' && value !== 'YEAR' && value !== 'CUSTOM') {
      return;
    }
    try {
      await this.userConfigStore.update({ statesChartFilter: value });
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  async onSortModeChange(value: string): Promise<void> {
    if (
      value !== 'COVERAGE_DESC' &&
      value !== 'COVERAGE_ASC' &&
      value !== 'AVG_DESC' &&
      value !== 'AVG_ASC' &&
      value !== 'CUSTOM'
    ) {
      return;
    }
    try {
      await this.userConfigStore.update({ statesSortMode: value });
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  onCardPointerDown(event: PointerEvent, stateId: string): void {
    const visibleIds = this.sortedItems().map((i) => i.state.id);
    this.reorder.start(
      event,
      stateId,
      visibleIds,
      this.statesListRef?.nativeElement,
      (nextVisible) => {
        void this.commitStateOrder(nextVisible);
      },
      {
        onDragStart: () => this.sound.play('drag.start'),
        onDragEnd: () => this.sound.play('drag.drop'),
      },
    );
  }

  private async commitStateOrder(reorderedVisibleIds: string[]): Promise<void> {
    const nextOrder = mergeVisibleOrder(
      this.items().map((i) => i.state.id),
      this.customOrder(),
      reorderedVisibleIds,
    );
    try {
      await this.userConfigStore.update({
        statesSortMode: 'CUSTOM',
        statesCustomOrder: nextOrder,
      });
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  effectiveRangeFor(state: StateDefinition): StateChartRange {
    return resolveEffectiveStateChartRange(this.globalChartFilter(), state.chartRange);
  }

  getStateSeries(stateId: string): StateAnalyticsSeries | null {
    return this.seriesMap().get(stateId) ?? null;
  }

  async onDateChange(nextDate: string): Promise<void> {
    if (!nextDate) return;
    if (nextDate > this.todayDate) {
      this.errorMessage.set(this.i18n.t().states.futureError);
      return;
    }
    this.errorMessage.set(null);
    this.selectedDate.set(nextDate);
    await this.loadForDate(nextDate);
  }

  async onLogValue(stateId: string, value: number | null): Promise<void> {
    this.errorMessage.set(null);
    try {
      const result = await this.stateGateway.logDay({
        stateId,
        date: this.selectedDate(),
        value,
      });
      this.items.set(result.items);
      this.sound.play(value === null ? 'state.clear' : 'state.record');
      await this.loadAnalytics();
    } catch (err) {
      this.sound.play('action.error');
      const msg = err instanceof Error ? err.message : '';
      this.errorMessage.set(
        msg.includes('INVALID_STATE_VALUE')
          ? this.i18n.t().states.rangeError
          : this.i18n.t().states.futureError,
      );
    }
  }

  onCreateToggle(open: boolean): void {
    this.formError.set(null);
    this.editingState.set(null);
    this.createOpen.set(open);
  }

  openEditModal(state: StateDefinition): void {
    this.createOpen.set(false);
    this.editingState.set(state);
    this.formError.set(null);
    this.formModalOpen.set(true);
  }

  closeFormModal(): void {
    this.createOpen.set(false);
    this.formModalOpen.set(false);
    this.formError.set(null);
    this.editingState.set(null);
  }

  async onSaveState(payload: StateFormPayload): Promise<void> {
    this.formSaving.set(true);
    this.formError.set(null);
    try {
      if (payload.id) {
        await this.stateGateway.update({
          id: payload.id,
          name: payload.name,
          minScale: payload.minScale,
          maxScale: payload.maxScale,
          decimalPlaces: payload.decimalPlaces,
          unit: payload.unit ?? null,
          chartRange: payload.chartRange,
        });
      } else {
        await this.stateGateway.create({
          name: payload.name,
          minScale: payload.minScale,
          maxScale: payload.maxScale,
          decimalPlaces: payload.decimalPlaces,
          unit: payload.unit,
        });
        this.sound.play('entity.create');
      }
      this.closeFormModal();
      await this.reloadAll();
    } catch (err) {
      this.sound.play('action.error');
      this.formError.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.formSaving.set(false);
    }
  }

  async onArchiveState(stateId: string): Promise<void> {
    await this.stateGateway.archive({ id: stateId });
    this.sound.play('entity.delete');
    this.pendingDeleteState.set(null);
    await this.reloadAll();
  }

  async onDeleteStateForever(stateId: string): Promise<void> {
    await this.stateGateway.delete({ id: stateId });
    this.sound.play('entity.delete');
    this.pendingDeleteState.set(null);
    await this.reloadAll();
  }

  async onRestoreState(stateId: string): Promise<void> {
    await this.stateGateway.update({ id: stateId, archived: false });
    await this.reloadAll();
  }

  private async reloadAll(): Promise<void> {
    await Promise.all([
      this.loadForDate(this.selectedDate()),
      this.loadArchived(),
      this.loadAnalytics(),
    ]);
  }

  private async loadForDate(targetDate: string): Promise<void> {
    const result = await this.stateGateway.getDayLogs({ date: targetDate });
    this.items.set(result.items);
  }

  private async loadArchived(): Promise<void> {
    const all = await this.stateGateway.list({ includeArchived: true });
    this.archivedStates.set(all.filter((s) => s.archived));
  }

  private async loadAnalytics(): Promise<void> {
    try {
      const overview = await this.analyticsGateway.getOverview();
      const map = new Map<string, StateAnalyticsSeries>();
      for (const s of overview.states) {
        map.set(s.state.id, s);
      }
      this.seriesMap.set(map);
    } catch {
      // Optional during initial mount
    }
  }
}
