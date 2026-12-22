import { Component, OnInit, computed, inject, signal } from '@angular/core';
import type {
  HabitAnalyticsSummary,
  HabitDayItem,
  HabitDefinition,
} from '@cadenze/shared';
import { ANALYTICS_GATEWAY } from '../../core/gateways/analytics.gateway';
import { HABIT_GATEWAY } from '../../core/gateways/habit.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { RollingCounterComponent } from '../../shared/ui/rolling-counter.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { HabitHeatmapComponent } from '../analytics/habit-heatmap.component';
import { HabitDeleteModalComponent } from './habit-delete-modal.component';
import { HabitFormModalComponent, type HabitFormPayload } from './habit-form-modal.component';

type HabitFilter = 'ALL' | 'BOOLEAN' | 'DISCRETE' | 'ARCHIVED';

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

interface DayHeader {
  date: string;
  dayNum: string;
  shortLabel: string;
}

@Component({
  selector: 'app-habits-page',
  standalone: true,
  imports: [
    HabitDeleteModalComponent,
    HabitFormModalComponent,
    HabitHeatmapComponent,
    LineIconComponent,
    LiquidCreateComponent,
    RollingCounterComponent,
    SegmentedTabsComponent,
  ],
  host: { class: 'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-sidebar)]' },
  template: `
    <!-- Studio Header -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-[var(--bg-sidebar)] px-5">
      <div class="flex min-w-0 items-center gap-4">
        <div class="w-80 shrink-0">
          <app-segmented-tabs
            [tabs]="filterTabs()"
            [activeId]="activeFilter()"
            size="sm"
            (selectTab)="onFilterChange($event)"
          />
        </div>

        <div class="hidden items-center gap-2 font-mono text-[11px] xl:flex">
          <span class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 text-[var(--text-muted)]">
            {{ i18n.t().habits.completedToday }}
            <strong class="ml-1 text-[var(--accent-color)]">{{ completedTodayCount() }}/{{ items().length }}</strong>
          </span>
          <span class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 text-[var(--text-muted)]">
            {{ i18n.t().habits.bestStreak }}
            <strong class="ml-1 text-[var(--text-primary)]">{{ bestStreak() }}d</strong>
          </span>
          <span class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 text-[var(--text-muted)]">
            {{ i18n.t().habits.consistency }}
            <strong class="ml-1 text-[var(--text-primary)]">{{ avgConsistency() }}%</strong>
          </span>
        </div>
      </div>

      <!-- Navegador de fecha retroactivo -->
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
    </header>

    <div class="flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-6 pb-24">
      <div class="mx-auto max-w-6xl space-y-4">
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
          <!-- Encabezado de la matriz de 7 dias -->
          @if (filteredItems().length > 0) {
            <div class="hidden items-center justify-end gap-2 px-4 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] lg:flex">
              <span class="mr-2">{{ i18n.t().habits.weeklyMatrix }}</span>
              @for (day of weekHeaders(); track day.date) {
                <div class="flex w-10 flex-col items-center font-mono">
                  <span class="opacity-70">{{ day.shortLabel }}</span>
                  <span [class.text-[var(--accent-color)]]="day.date === selectedDate()">{{ day.dayNum }}</span>
                </div>
              }
              <span class="w-16 text-right"></span>
            </div>
          }

          @if (filteredItems().length === 0) {
            <div class="rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-12 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().habits.empty }}
            </div>
          } @else {
            <div class="space-y-4">
              @for (item of filteredItems(); track item.habit.id) {
                <article
                  class="rounded-2xl border-[1.5px] bg-[var(--bg-card)] p-4 transition-colors duration-[220ms]"
                  [style.border-color]="item.entry?.completed ? 'var(--accent-color)' : 'var(--border-subtle)'"
                >
                  <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <!-- Control principal del dia -->
                    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-4">
                      @if (item.habit.modality === 'BOOLEAN') {
                        <button
                          type="button"
                          (click)="onToggleDayBoolean(item.habit.id, selectedDate(), !(item.entry?.completed ?? false))"
                          class="flex min-w-0 cursor-pointer items-center gap-3 text-left"
                        >
                          <span
                            class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition-colors duration-[220ms]"
                            [style.background-color]="item.entry?.completed ? 'var(--accent-color)' : 'var(--bg-elevated)'"
                            [style.border]="item.entry?.completed ? '1.5px solid var(--accent-color)' : '1.5px solid var(--border-strong)'"
                          >
                            <span
                              class="h-4 w-4 rounded-full transition-all duration-[240ms] ease-[cubic-bezier(0.34,1.38,0.64,1)]"
                              [style.background-color]="item.entry?.completed ? 'var(--bg-primary)' : 'rgba(238,227,225,0.55)'"
                              [style.transform]="item.entry?.completed ? 'translateX(19px)' : 'translateX(0)'"
                            ></span>
                          </span>
                          <div class="min-w-0">
                            <p class="truncate text-sm font-bold text-[var(--text-primary)]">{{ item.habit.name }}</p>
                            <p class="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">{{ item.habit.recurrence }}</p>
                          </div>
                        </button>
                      } @else {
                        <div class="flex flex-wrap items-center gap-4">
                          <div class="min-w-[140px]">
                            <p class="truncate text-sm font-bold text-[var(--text-primary)]">{{ item.habit.name }}</p>
                            <p class="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">{{ item.habit.recurrence }}</p>
                          </div>
                          <app-rolling-counter
                            [value]="item.entry?.value ?? 0"
                            [threshold]="item.habit.targetThreshold"
                            [unit]="item.habit.unit ?? ''"
                            (valueChange)="onLogDiscrete(item.habit.id, selectedDate(), $event)"
                          />
                        </div>
                      }
                    </div>

                    <!-- Matriz interactiva de 7 dias + racha + acciones -->
                    <div class="flex flex-wrap items-center gap-2">
                      <div class="flex items-center gap-2">
                        @for (day of weekHeaders(); track day.date) {
                          <button
                            type="button"
                            (click)="onQuickMatrixClick(item, day.date)"
                            [title]="day.date"
                            class="flex h-10 w-10 cursor-pointer flex-col items-center justify-center rounded-xl border-[1.5px] font-mono text-[10px] font-bold transition-transform duration-[140ms] active:scale-95"
                            [style.background-color]="isDayCompleted(item.habit.id, day.date) ? 'var(--accent-color)' : 'var(--bg-primary)'"
                            [style.border-color]="isDayCompleted(item.habit.id, day.date) ? 'var(--accent-color)' : day.date === selectedDate() ? 'var(--border-strong)' : 'var(--border-subtle)'"
                            [style.color]="isDayCompleted(item.habit.id, day.date) ? 'var(--bg-primary)' : 'var(--text-muted)'"
                          >
                            @if (item.habit.modality === 'DISCRETE') {
                              <span>{{ getDayValue(item.habit.id, day.date) }}</span>
                            } @else if (isDayCompleted(item.habit.id, day.date)) {
                              <app-line-icon name="check" [size]="14" [strokeWidth]="3" />
                            } @else {
                              <span>{{ day.dayNum }}</span>
                            }
                          </button>
                        }
                      </div>

                      <div class="ml-2 flex w-24 items-center justify-end gap-1.5">
                        <button
                          type="button"
                          (click)="toggleExpanded(item.habit.id)"
                          [title]="i18n.t().analytics.heatmapMonthly"
                          class="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-bold transition-colors"
                          [style.background-color]="item.entry?.completed ? 'var(--surface-aux)' : 'transparent'"
                          [style.color]="item.entry?.completed ? 'var(--text-primary)' : 'var(--text-muted)'"
                        >
                          @if (item.monthlyStats.currentStreak > 0) {
                            <app-line-icon
                              name="flame"
                              [size]="12"
                              [animated]="!!item.entry?.completed"
                              [style.color]="item.entry?.completed ? 'var(--accent-color)' : 'var(--text-muted)'"
                            />
                          }
                          <span>{{ item.monthlyStats.currentStreak }}d</span>
                        </button>
                        <button
                          type="button"
                          (click)="openEditModal(item.habit)"
                          class="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <app-line-icon name="edit" [size]="14" />
                        </button>
                        <button
                          type="button"
                          (click)="pendingDeleteHabit.set(item.habit)"
                          class="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <app-line-icon name="trash" [size]="14" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- Heatmap mensual expandible -->
                  @if (expandedHabitId() === item.habit.id) {
                    @if (getHabitAnalytics(item.habit.id); as summary) {
                      <div class="mt-4 border-t-[1.5px] border-[var(--border-subtle)] pt-4">
                        <app-habit-heatmap [cells]="summary.monthlyHeatmap" mode="month" />
                      </div>
                    }
                  }
                </article>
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
  readonly i18n = inject(I18nService);

  readonly todayDate = formatDateKey(new Date());
  readonly selectedDate = signal(this.todayDate);
  readonly activeFilter = signal<HabitFilter>('ALL');

  readonly items = signal<HabitDayItem[]>([]);
  readonly archivedHabits = signal<HabitDefinition[]>([]);
  readonly matrixLogs = signal<Map<string, Map<string, { completed: boolean; value: number }>>>(
    new Map(),
  );
  readonly analyticsMap = signal<Map<string, HabitAnalyticsSummary>>(new Map());
  readonly expandedHabitId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly createOpen = signal(false);
  readonly formModalOpen = signal(false);
  readonly formSaving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly editingHabit = signal<HabitDefinition | null>(null);
  readonly pendingDeleteHabit = signal<HabitDefinition | null>(null);

  readonly filterTabs = computed((): SegmentedTabItem[] => {
    const t = this.i18n.t().habits;
    return [
      { id: 'ALL', label: t.filterAll },
      { id: 'BOOLEAN', label: 'Sí/No' },
      { id: 'DISCRETE', label: 'Cnt' },
      { id: 'ARCHIVED', label: t.archivedLabel, count: this.archivedHabits().length },
    ];
  });

  readonly weekDates = computed(() => {
    const end = this.selectedDate();
    return Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
  });

  readonly weekHeaders = computed((): DayHeader[] => {
    const locale = this.i18n.language() === 'en' ? 'en-US' : 'es-ES';
    const formatter = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
    return this.weekDates().map((date) => {
      const [y, m, d] = date.split('-').map(Number);
      const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
      return {
        date,
        dayNum: String(d ?? '').padStart(2, '0'),
        shortLabel: formatter.format(dt).toUpperCase(),
      };
    });
  });

  readonly filteredItems = computed(() => {
    const f = this.activeFilter();
    const list = this.items();
    if (f === 'BOOLEAN') return list.filter((i) => i.habit.modality === 'BOOLEAN');
    if (f === 'DISCRETE') return list.filter((i) => i.habit.modality === 'DISCRETE');
    return list;
  });

  readonly completedTodayCount = computed(
    () => this.items().filter((i) => i.entry?.completed).length,
  );

  readonly bestStreak = computed(() =>
    this.items().reduce((max, i) => Math.max(max, i.monthlyStats.currentStreak), 0),
  );

  readonly avgConsistency = computed(() => {
    const list = this.items();
    if (list.length === 0) return 0;
    return Math.round(
      list.reduce((sum, i) => sum + i.monthlyStats.adherenceRate, 0) / list.length,
    );
  });

  async ngOnInit(): Promise<void> {
    await this.reloadAll();
  }

  onFilterChange(id: string): void {
    if (id === 'ALL' || id === 'BOOLEAN' || id === 'DISCRETE' || id === 'ARCHIVED') {
      this.activeFilter.set(id);
    }
  }

  async onDateChange(nextDate: string): Promise<void> {
    if (!nextDate) return;
    if (nextDate > this.todayDate) {
      this.errorMessage.set(this.i18n.t().habits.futureError);
      return;
    }
    this.errorMessage.set(null);
    this.selectedDate.set(nextDate);
    await this.loadMatrix();
  }

  async shiftDate(delta: number): Promise<void> {
    await this.onDateChange(addDays(this.selectedDate(), delta));
  }

  isDayCompleted(habitId: string, date: string): boolean {
    return this.matrixLogs().get(habitId)?.get(date)?.completed ?? false;
  }

  getDayValue(habitId: string, date: string): number {
    return this.matrixLogs().get(habitId)?.get(date)?.value ?? 0;
  }

  toggleExpanded(habitId: string): void {
    this.expandedHabitId.update((curr) => (curr === habitId ? null : habitId));
  }

  getHabitAnalytics(habitId: string): HabitAnalyticsSummary | null {
    return this.analyticsMap().get(habitId) ?? null;
  }

  async onQuickMatrixClick(item: HabitDayItem, date: string): Promise<void> {
    if (item.habit.modality === 'BOOLEAN') {
      await this.onToggleDayBoolean(item.habit.id, date, !this.isDayCompleted(item.habit.id, date));
      return;
    }
    const current = this.getDayValue(item.habit.id, date);
    const next = current >= item.habit.targetThreshold ? 0 : item.habit.targetThreshold;
    await this.onLogDiscrete(item.habit.id, date, next);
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
    await Promise.all([this.loadMatrix(), this.loadArchived(), this.loadAnalytics()]);
  }

  private async loadMatrix(): Promise<void> {
    const dates = this.weekDates();
    const results = await Promise.all(dates.map((date) => this.habitGateway.getDayLogs({ date })));
    const map = new Map<string, Map<string, { completed: boolean; value: number }>>();

    results.forEach((res, idx) => {
      const date = dates[idx]!;
      for (const item of res.items) {
        if (!map.has(item.habit.id)) {
          map.set(item.habit.id, new Map());
        }
        map.get(item.habit.id)!.set(date, {
          completed: item.entry?.completed ?? false,
          value: item.entry?.value ?? 0,
        });
      }
    });

    this.matrixLogs.set(map);
    this.items.set(results[results.length - 1]?.items ?? []);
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
      // Analytics optional for matrix interaction
    }
  }
}
