import { Component, OnInit, computed, inject, signal } from '@angular/core';
import type {
  HabitAnalyticsSummary,
  HabitDayItem,
  HabitDefinition,
  HabitGlobalHeatmapFilter,
  HabitHeatmapRange,
} from '@cadenze/shared';
import { ANALYTICS_GATEWAY } from '../../core/gateways/analytics.gateway';
import { HABIT_GATEWAY } from '../../core/gateways/habit.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { HabitCardComponent } from './habit-card.component';
import { HabitCollectiveSummaryComponent } from './habit-collective-summary.component';
import { HabitDeleteModalComponent } from './habit-delete-modal.component';
import { HabitFormModalComponent, type HabitFormPayload } from './habit-form-modal.component';
import {
  addDaysUtc,
  buildCollectiveHeatmap,
  computeCollectiveCompliance,
  computeCollectiveStreak,
  resolveEffectiveHeatmapRange,
} from './habits-heatmap.helper';

type HabitFilter = 'ALL' | 'BOOLEAN' | 'DISCRETE' | 'ARCHIVED';

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-habits-page',
  standalone: true,
  imports: [
    HabitCardComponent,
    HabitCollectiveSummaryComponent,
    HabitDeleteModalComponent,
    HabitFormModalComponent,
    LineIconComponent,
    LiquidCreateComponent,
    SegmentedTabsComponent,
  ],
  host: { class: 'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-sidebar)]' },
  template: `
    <!-- Studio Header -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-[var(--bg-sidebar)] px-5">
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
        <!-- Global mini-heatmap range selector (works like /analytics global filter) -->
        <select
          data-testid="habits-global-heatmap-filter"
          [value]="globalHeatmapFilter()"
          (change)="onGlobalHeatmapFilterChange($any($event.target).value)"
          class="h-8 cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
        >
          <option value="WEEK">{{ i18n.t().habits.rangeWeek }}</option>
          <option value="MONTH">{{ i18n.t().habits.rangeMonth }}</option>
          <option value="YEAR">{{ i18n.t().habits.rangeYear }}</option>
          <option value="CUSTOM">{{ i18n.t().habits.rangeCustom }}</option>
        </select>

        <!-- Navegador de fecha retroactivo sincronizado con el heatmap colectivo -->
        <div class="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            (click)="shiftDate(-1)"
            class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="chevron-left" [size]="14" />
          </button>
          <input
            type="date"
            [value]="selectedDate()"
            [max]="todayDate"
            (change)="onDateChange($any($event.target).value)"
            class="h-8 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
          />
          <button
            type="button"
            [disabled]="selectedDate() >= todayDate"
            (click)="shiftDate(1)"
            class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <app-line-icon name="chevron-right" [size]="14" />
          </button>
          @if (selectedDate() !== todayDate) {
            <button
              type="button"
              (click)="onDateChange(todayDate)"
              class="h-8 cursor-pointer rounded-lg border-[1.5px] border-[var(--accent-color)]/60 bg-[var(--bg-primary)] px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-color)] hover:bg-[var(--accent-color)] hover:text-[var(--bg-primary)]"
            >
              {{ i18n.t().habits.todayLabel }}
            </button>
          }
        </div>
      </div>
    </header>

    <div class="flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-6 pb-24">
      <div class="mx-auto max-w-6xl space-y-5">
        @if (errorMessage()) {
          <div class="rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs text-[var(--text-primary)]">
            {{ errorMessage() }}
          </div>
        }

        @if (activeFilter() === 'ARCHIVED') {
          @if (archivedHabits().length === 0) {
            <div class="rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().habits.empty }}
            </div>
          } @else {
            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (archived of archivedHabits(); track archived.id) {
                <div class="flex items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3.5">
                  <div class="min-w-0">
                    <p class="truncate text-sm font-semibold text-[var(--text-muted)]">{{ archived.name }}</p>
                    <p class="mt-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">{{ archived.modality }} · {{ archived.recurrence }}</p>
                  </div>
                  <button
                    type="button"
                    (click)="onRestoreHabit(archived.id)"
                    class="cursor-pointer rounded-lg border-[1.5px] border-[var(--accent-color)]/60 bg-[var(--bg-primary)] px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--accent-color)] hover:bg-[var(--accent-color)] hover:text-[var(--bg-primary)]"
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

          <!-- 2-column individual habit card grid -->
          @if (filteredItems().length === 0) {
            <div class="rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-12 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().habits.empty }}
            </div>
          } @else {
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              @for (item of filteredItems(); track item.habit.id) {
                <app-habit-card
                  [item]="item"
                  [summary]="getHabitAnalytics(item.habit.id)"
                  [heatmapRange]="effectiveRangeFor(item.habit)"
                  [selectedDate]="selectedDate()"
                  [todayDate]="todayDate"
                  (toggleBoolean)="onToggleDayBoolean(item.habit.id, selectedDate(), $event)"
                  (changeValue)="onLogDiscrete(item.habit.id, selectedDate(), $event)"
                  (edit)="openEditModal(item.habit)"
                  (remove)="pendingDeleteHabit.set(item.habit)"
                />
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
export class HabitsPageComponent implements OnInit {
  private readonly habitGateway = inject(HABIT_GATEWAY);
  private readonly analyticsGateway = inject(ANALYTICS_GATEWAY);
  private readonly userConfigStore = inject(UserConfigStoreService);
  readonly i18n = inject(I18nService);

  readonly todayDate = formatDateKey(new Date());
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

  effectiveRangeFor(habit: HabitDefinition): HabitHeatmapRange {
    return resolveEffectiveHeatmapRange(this.globalHeatmapFilter(), habit.heatmapRange);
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

  async shiftDate(delta: number): Promise<void> {
    await this.onDateChange(addDaysUtc(this.selectedDate(), delta));
  }

  getHabitAnalytics(habitId: string): HabitAnalyticsSummary | null {
    return this.analyticsMap().get(habitId) ?? null;
  }

  async onToggleDayBoolean(habitId: string, date: string, completed: boolean): Promise<void> {
    this.errorMessage.set(null);
    await this.habitGateway.logDay({ habitId, date, completed });
    await this.reloadAll();
  }

  async onLogDiscrete(habitId: string, date: string, value: number): Promise<void> {
    this.errorMessage.set(null);
    await this.habitGateway.logDay({ habitId, date, value });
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
      }
      this.closeFormModal();
      await this.reloadAll();
    } catch (err) {
      this.formError.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.formSaving.set(false);
    }
  }

  async onArchiveHabit(habitId: string): Promise<void> {
    await this.habitGateway.archive({ id: habitId });
    this.pendingDeleteHabit.set(null);
    await this.reloadAll();
  }

  async onDeleteHabitForever(habitId: string): Promise<void> {
    await this.habitGateway.delete({ id: habitId });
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
