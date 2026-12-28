import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import {
  formatLocalDateKey,
  type HabitAnalyticsSummary,
  type HabitDayItem,
  type HabitDefinition,
  type HabitGlobalHeatmapFilter,
  type HabitHeatmapRange,
  type HabitSortMode,
} from '@cadenze/shared';
import { ANALYTICS_GATEWAY } from '../../core/gateways/analytics.gateway';
import { HABIT_GATEWAY } from '../../core/gateways/habit.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { DatePickerComponent } from '../../shared/ui/date-picker.component';
import { FilterSelectComponent, type FilterSelectOption } from '../../shared/ui/filter-select.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { PointerReorderController, mergeVisibleOrder } from '../../shared/ui/pointer-reorder.helper';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { HabitCardComponent } from './habit-card.component';
import { HabitCollectiveSummaryComponent } from './habit-collective-summary.component';
import { HabitDeleteModalComponent } from './habit-delete-modal.component';
import { HabitFormModalComponent, type HabitFormPayload } from './habit-form-modal.component';
import {
  buildCollectiveHeatmap,
  computeCollectiveCompliance,
  computeCollectiveStreak,
  computeHabitPeriodMetrics,
  resolveEffectiveHeatmapRange,
  sortHabitItems,
} from './habits-heatmap.helper';

type HabitFilter = 'ALL' | 'BOOLEAN' | 'DISCRETE' | 'ARCHIVED';

@Component({
  selector: 'app-habits-page',
  standalone: true,
  imports: [
    DatePickerComponent,
    FilterSelectComponent,
    HabitCardComponent,
    HabitCollectiveSummaryComponent,
    HabitDeleteModalComponent,
    HabitFormModalComponent,
    LiquidCreateComponent,
    SegmentedTabsComponent,
  ],
  host: { class: 'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-transparent' },
  template: `
    <!-- Studio Header -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-transparent px-5">
      <div class="flex min-w-0 items-center gap-3">
        <div class="w-[450px] max-w-full shrink-0">
          <app-segmented-tabs
            [tabs]="filterTabs()"
            [activeId]="activeFilter()"
            size="sm"
            (selectTab)="onFilterChange($event)"
          />
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <!-- Sort dropdown (highest coverage / lowest coverage / custom) -->
        <app-filter-select
          [label]="i18n.t().ui.filterSortLabel"
          [value]="sortMode()"
          [options]="sortOptions()"
          testId="habits-sort-select"
          (valueChange)="onSortModeChange($event)"
        />

        <!-- Global mini-heatmap range selector (works like /analytics global filter) -->
        <app-filter-select
          [label]="i18n.t().ui.filterRangeLabel"
          [value]="globalHeatmapFilter()"
          [options]="heatmapRangeOptions()"
          testId="habits-global-heatmap-filter"
          (valueChange)="onGlobalHeatmapFilterChange($event)"
        />

        <!-- Selector de fecha CADENZE sincronizado con el heatmap colectivo -->
        <app-date-picker
          [value]="selectedDate()"
          [max]="todayDate"
          [showSteppers]="true"
          align="right"
          (valueChange)="onDateChange($event)"
        />
      </div>
    </header>

    <div class="glass-canvas flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-6 pb-24">
      <div class="mx-auto max-w-6xl space-y-5">
        @if (errorMessage()) {
          <div class="glass-card rounded-xl px-4 py-2 text-xs text-[var(--text-primary)]">
            {{ errorMessage() }}
          </div>
        }

        @if (activeFilter() === 'ARCHIVED') {
          @if (archivedHabits().length === 0) {
            <div class="glass-card rounded-2xl p-10 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().habits.empty }}
            </div>
          } @else {
            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (archived of archivedHabits(); track archived.id) {
                <div class="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
                  <div class="min-w-0">
                    <p class="truncate text-sm font-semibold text-[var(--text-muted)]">{{ archived.name }}</p>
                    <p class="mt-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">{{ archived.modality }} · {{ archived.recurrence }}</p>
                  </div>
                  <button
                    type="button"
                    (click)="onRestoreHabit(archived.id)"
                    class="glass-control cursor-pointer rounded-lg border-[var(--accent-color)]/60 px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--accent-color)] hover:bg-[var(--accent-color)] hover:text-[var(--bg-primary)]"
                  >
                    {{ i18n.t().habits.restoreAction }}
                  </button>
                </div>
              }
            </div>
          }
        } @else {
          <!-- Fixed full-width collective summary -->
          <app-habit-collective-summary
            [activeCount]="filteredHabits().length"
            [heatmap]="collectiveHeatmap()"
            [compliance]="collectiveCompliance()"
            [collectiveStreak]="collectiveStreak()"
            [selectedDate]="selectedDate()"
            [todayDate]="todayDate"
            (selectDate)="onDateChange($event)"
          />

          <!-- 2-column individual habit card grid (Pointer Events live reorder) -->
          @if (displayedItems().length === 0) {
            <div class="glass-card rounded-2xl p-12 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().habits.empty }}
            </div>
          } @else {
            <div #habitsGrid class="grid grid-cols-1 gap-4 md:grid-cols-2">
              @for (item of displayedItems(); track item.habit.id) {
                <div
                  [attr.data-reorder-id]="item.habit.id"
                  (pointerdown)="onCardPointerDown($event, item.habit.id)"
                  class="cursor-grab active:cursor-grabbing"
                >
                  <app-habit-card
                    [item]="item"
                    [summary]="getHabitAnalytics(item.habit.id)"
                    [heatmapRange]="effectiveRangeFor(item.habit)"
                    [selectedDate]="selectedDate()"
                    [todayDate]="todayDate"
                    [dragging]="reorder.draggingId() === item.habit.id"
                    (toggleBoolean)="onToggleDayBoolean(item.habit.id, selectedDate(), $event)"
                    (changeValue)="onLogDiscrete(item.habit.id, selectedDate(), $event)"
                    (edit)="openEditModal(item.habit)"
                    (remove)="pendingDeleteHabit.set(item.habit)"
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
      [title]="i18n.t().habits.newHabit"
      triggerTestId="habit-add-btn"
      panelWidthClass="w-[340px] max-w-[calc(100vw-2rem)]"
      (openChange)="onCreateToggle($event)"
    >
      @if (createOpen()) {
        <app-habit-form-modal
          [inline]="true"
          [saving]="formSaving()"
          [externalError]="formError()"
          (save)="onSaveHabit($event)"
          (cancel)="createOpen.set(false)"
        />
      }
    </app-liquid-create>

    @if (formModalOpen()) {
      <app-habit-form-modal
        [habit]="editingHabit()"
        [saving]="formSaving()"
        [externalError]="formError()"
        (save)="onSaveHabit($event)"
        (cancel)="closeFormModal()"
      />
    }

    @if (pendingDeleteHabit(); as target) {
      <app-habit-delete-modal
        [habit]="target"
        (archive)="onArchiveHabit(target.id)"
        (deleteForever)="onDeleteHabitForever(target.id)"
        (cancel)="pendingDeleteHabit.set(null)"
      />
    }
  `,
})
export class HabitsPageComponent implements OnInit, OnDestroy {
  @ViewChild('habitsGrid') private habitsGridRef?: ElementRef<HTMLElement>;

  private readonly habitGateway = inject(HABIT_GATEWAY);
  private readonly analyticsGateway = inject(ANALYTICS_GATEWAY);
  private readonly userConfigStore = inject(UserConfigStoreService);
  readonly i18n = inject(I18nService);
  private readonly sound = inject(SoundEffectsService);
  readonly reorder = new PointerReorderController();

  readonly todayDate = formatLocalDateKey(new Date());
  readonly selectedDate = signal(this.todayDate);
  readonly activeFilter = signal<HabitFilter>('ALL');

  readonly items = signal<HabitDayItem[]>([]);
  readonly archivedHabits = signal<HabitDefinition[]>([]);
  readonly analyticsMap = signal<Map<string, HabitAnalyticsSummary>>(new Map());
  readonly errorMessage = signal<string | null>(null);

  readonly createOpen = signal(false);
  readonly formModalOpen = signal(false);
  readonly formSaving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly editingHabit = signal<HabitDefinition | null>(null);
  readonly pendingDeleteHabit = signal<HabitDefinition | null>(null);

  readonly globalHeatmapFilter = computed<HabitGlobalHeatmapFilter>(
    () => this.userConfigStore.config()?.habitsHeatmapFilter ?? 'WEEK',
  );

  readonly sortMode = computed<HabitSortMode>(
    () => this.userConfigStore.config()?.habitsSortMode ?? 'CUSTOM',
  );

  readonly customOrder = computed<string[]>(
    () => this.userConfigStore.config()?.habitsCustomOrder ?? [],
  );

  readonly sortOptions = computed((): FilterSelectOption[] => {
    const t = this.i18n.t().habits;
    return [
      { value: 'COVERAGE_DESC', label: t.sortCoverageDesc },
      { value: 'COVERAGE_ASC', label: t.sortCoverageAsc },
      { value: 'CUSTOM', label: t.sortCustom },
    ];
  });

  readonly heatmapRangeOptions = computed((): FilterSelectOption[] => {
    const t = this.i18n.t().habits;
    return [
      { value: 'WEEK', label: t.rangeWeek },
      { value: 'MONTH', label: t.rangeMonth },
      { value: 'YEAR', label: t.rangeYear },
      { value: 'CUSTOM', label: t.rangeCustom },
    ];
  });

  readonly filterTabs = computed((): SegmentedTabItem[] => {
    const t = this.i18n.t().habits;
    return [
      { id: 'ALL', label: t.filterAll },
      { id: 'BOOLEAN', label: t.filterBoolean },
      { id: 'DISCRETE', label: t.filterDiscrete },
      { id: 'ARCHIVED', label: t.archivedLabel, count: this.archivedHabits().length },
    ];
  });

  readonly activeHabits = computed(() => this.items().map((i) => i.habit));

  readonly filteredItems = computed(() => {
    const f = this.activeFilter();
    const list = this.items();
    if (f === 'BOOLEAN') return list.filter((i) => i.habit.modality === 'BOOLEAN');
    if (f === 'DISCRETE') return list.filter((i) => i.habit.modality === 'DISCRETE');
    return list;
  });

  readonly filteredHabits = computed(() => this.filteredItems().map((i) => i.habit));

  readonly complianceById = computed(() => {
    const map = new Map<string, number>();
    const analytics = this.analyticsMap();
    const refDate = this.selectedDate();
    for (const item of this.filteredItems()) {
      const metrics = computeHabitPeriodMetrics(
        item.habit,
        analytics.get(item.habit.id) ?? null,
        this.effectiveRangeFor(item.habit),
        refDate,
        this.todayDate,
      );
      map.set(item.habit.id, metrics.complianceRate);
    }
    return map;
  });

  readonly sortedItems = computed(() =>
    sortHabitItems(
      this.filteredItems(),
      this.sortMode(),
      this.customOrder(),
      this.complianceById(),
    ),
  );

  readonly displayedItems = computed(() => {
    const live = this.reorder.liveOrder();
    const base = this.sortedItems();
    if (!live) return base;
    const byId = new Map(base.map((item) => [item.habit.id, item]));
    return live.map((id) => byId.get(id)).filter((item): item is HabitDayItem => Boolean(item));
  });

  readonly collectiveHeatmap = computed(() =>
    buildCollectiveHeatmap(
      this.filteredHabits(),
      this.analyticsMap(),
      this.todayDate,
      this.i18n.language(),
    ),
  );

  readonly collectiveCompliance = computed(() =>
    computeCollectiveCompliance(this.collectiveHeatmap(), this.selectedDate()),
  );

  readonly collectiveStreak = computed(() =>
    computeCollectiveStreak(this.filteredHabits(), this.analyticsMap(), this.todayDate),
  );

  async ngOnInit(): Promise<void> {
    if (!this.userConfigStore.config()) {
      try {
        await this.userConfigStore.load();
      } catch {
        // Fallback to default WEEK if config cannot be loaded
      }
    }
    await this.reloadAll();
  }

  ngOnDestroy(): void {
    this.reorder.destroy();
  }

  onFilterChange(id: string): void {
    if (id === 'ALL' || id === 'BOOLEAN' || id === 'DISCRETE' || id === 'ARCHIVED') {
      this.activeFilter.set(id);
    }
  }

  async onGlobalHeatmapFilterChange(value: string): Promise<void> {
    if (value !== 'WEEK' && value !== 'MONTH' && value !== 'YEAR' && value !== 'CUSTOM') {
      return;
    }
    try {
      await this.userConfigStore.update({ habitsHeatmapFilter: value });
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  async onSortModeChange(value: string): Promise<void> {
    if (value !== 'COVERAGE_DESC' && value !== 'COVERAGE_ASC' && value !== 'CUSTOM') {
      return;
    }
    try {
      await this.userConfigStore.update({ habitsSortMode: value });
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  onCardPointerDown(event: PointerEvent, habitId: string): void {
    const visibleIds = this.sortedItems().map((i) => i.habit.id);
    this.reorder.start(
      event,
      habitId,
      visibleIds,
      this.habitsGridRef?.nativeElement,
      (nextVisible) => {
        void this.commitHabitOrder(nextVisible);
      },
      {
        onDragStart: () => this.sound.play('drag.start'),
        onDragEnd: () => this.sound.play('drag.drop'),
      },
    );
  }

  private async commitHabitOrder(reorderedVisibleIds: string[]): Promise<void> {
    const nextOrder = mergeVisibleOrder(
      this.activeHabits().map((h) => h.id),
      this.customOrder(),
      reorderedVisibleIds,
    );
    try {
      await this.userConfigStore.update({
        habitsSortMode: 'CUSTOM',
        habitsCustomOrder: nextOrder,
      });
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  effectiveRangeFor(habit: HabitDefinition): HabitHeatmapRange {
    return resolveEffectiveHeatmapRange(
      this.globalHeatmapFilter(),
      habit.heatmapRange,
      habit.recurrence,
    );
  }

  async onDateChange(nextDate: string): Promise<void> {
    if (!nextDate) return;
    if (nextDate > this.todayDate) {
      this.errorMessage.set(this.i18n.t().habits.futureError);
      return;
    }
    this.errorMessage.set(null);
    this.selectedDate.set(nextDate);
    await this.loadDayItems();
  }

  getHabitAnalytics(habitId: string): HabitAnalyticsSummary | null {
    return this.analyticsMap().get(habitId) ?? null;
  }

  async onToggleDayBoolean(habitId: string, date: string, completed: boolean): Promise<void> {
    this.errorMessage.set(null);
    await this.habitGateway.logDay({ habitId, date, completed });
    this.sound.play(completed ? 'habit.complete' : 'habit.uncheck');
    await this.reloadAll();
  }

  async onLogDiscrete(habitId: string, date: string, value: number): Promise<void> {
    this.errorMessage.set(null);
    const prevCompleted = this.items().find((i) => i.habit.id === habitId)?.entry?.completed ?? false;
    const res = await this.habitGateway.logDay({ habitId, date, value });
    const nextCompleted = res.items.find((i) => i.habit.id === habitId)?.entry?.completed ?? false;
    if (nextCompleted && !prevCompleted) {
      this.sound.play('habit.complete');
    }
    await this.reloadAll();
  }

  onCreateToggle(open: boolean): void {
    this.formError.set(null);
    this.editingHabit.set(null);
    this.createOpen.set(open);
  }

  openEditModal(habit: HabitDefinition): void {
    this.createOpen.set(false);
    this.editingHabit.set(habit);
    this.formError.set(null);
    this.formModalOpen.set(true);
  }

  closeFormModal(): void {
    this.createOpen.set(false);
    this.formModalOpen.set(false);
    this.formError.set(null);
    this.editingHabit.set(null);
  }

  async onSaveHabit(payload: HabitFormPayload): Promise<void> {
    this.formSaving.set(true);
    this.formError.set(null);
    try {
      if (payload.id) {
        await this.habitGateway.update({
          id: payload.id,
          name: payload.name,
          modality: payload.modality,
          recurrence: payload.recurrence,
          targetThreshold: payload.targetThreshold,
          unit: payload.unit ?? null,
          heatmapRange: payload.heatmapRange,
        });
      } else {
        await this.habitGateway.create({
          name: payload.name,
          modality: payload.modality,
          recurrence: payload.recurrence,
          targetThreshold: payload.targetThreshold,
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

  async onArchiveHabit(habitId: string): Promise<void> {
    await this.habitGateway.archive({ id: habitId });
    this.sound.play('entity.delete');
    this.pendingDeleteHabit.set(null);
    await this.reloadAll();
  }

  async onDeleteHabitForever(habitId: string): Promise<void> {
    await this.habitGateway.delete({ id: habitId });
    this.sound.play('entity.delete');
    this.pendingDeleteHabit.set(null);
    await this.reloadAll();
  }

  async onRestoreHabit(habitId: string): Promise<void> {
    await this.habitGateway.update({ id: habitId, archived: false });
    await this.reloadAll();
  }

  private async reloadAll(): Promise<void> {
    await Promise.all([this.loadDayItems(), this.loadArchived(), this.loadAnalytics()]);
  }

  private async loadDayItems(): Promise<void> {
    const res = await this.habitGateway.getDayLogs({ date: this.selectedDate() });
    this.items.set(res.items);
  }

  private async loadArchived(): Promise<void> {
    const all = await this.habitGateway.list({ includeArchived: true });
    this.archivedHabits.set(all.filter((h) => h.archived));
  }

  private async loadAnalytics(): Promise<void> {
    try {
      const overview = await this.analyticsGateway.getOverview();
      const map = new Map<string, HabitAnalyticsSummary>();
      for (const h of overview.habits) {
        map.set(h.habit.id, h);
      }
      this.analyticsMap.set(map);
    } catch {
      // Analytics optional for daily logging
    }
  }
}
