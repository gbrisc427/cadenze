import { Component, OnInit, computed, inject, signal } from '@angular/core';
import type {
  AnalyticsTimeRange,
  StateAnalyticsSeries,
  StateDayItem,
  StateDefinition,
} from '@cadenze/shared';
import { ANALYTICS_GATEWAY } from '../../core/gateways/analytics.gateway';
import { STATE_GATEWAY } from '../../core/gateways/state.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import {
  computeStateRangeStats,
  filterStatePointsByRange,
} from '../analytics/analytics-range.helper';
import { StateEvolutionChartComponent } from '../analytics/state-evolution-chart.component';
import { StateDeleteModalComponent } from './state-delete-modal.component';
import { StateFormModalComponent, type StateFormPayload } from './state-form-modal.component';
import { StateRowComponent } from './state-row.component';

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-states-page',
  standalone: true,
  imports: [
    LineIconComponent,
    LiquidCreateComponent,
    SegmentedTabsComponent,
    StateDeleteModalComponent,
    StateEvolutionChartComponent,
    StateFormModalComponent,
    StateRowComponent,
  ],
  host: { class: 'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-sidebar)]' },
  template: `
    <!-- Studio Header -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-[var(--bg-sidebar)] px-5">
      <div class="flex items-center gap-3 font-mono text-[11px]">
        <span class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 text-[var(--text-muted)]">
          {{ i18n.t().states.recordedToday }}
          <strong class="ml-1 text-[var(--accent-color)]">{{ loggedTodayCount() }}/{{ items().length }}</strong>
        </span>
        <span class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 text-[var(--text-muted)]">
          {{ i18n.t().states.activeCount }}
          <strong class="ml-1 text-[var(--text-primary)]">{{ items().length }}</strong>
        </span>
        @if (archivedStates().length > 0) {
          <button
            type="button"
            (click)="showArchived.set(!showArchived())"
            class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 font-bold uppercase text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().states.archivedLabel }} ({{ archivedStates().length }})
          </button>
        }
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

    <!-- Split Master-Detail -->
    <div class="flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-6 pb-24">
      <div class="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
        <!-- Columna izquierda: sliders -->
        <div class="space-y-4 lg:col-span-5">
          @if (errorMessage()) {
            <div class="rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)]">
              {{ errorMessage() }}
            </div>
          }

          @if (items().length === 0) {
            <div class="rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().states.empty }}
            </div>
          } @else {
            @for (item of items(); track item.state.id) {
              <div
                (click)="selectedStateId.set(item.state.id)"
                class="cursor-pointer rounded-2xl transition-all duration-[180ms]"
                [class.ring-2]="selectedStateId() === item.state.id"
                [class.ring-[var(--accent-color)]]="selectedStateId() === item.state.id"
              >
                <app-state-row
                  [item]="item"
                  (changeValue)="onLogValue(item.state.id, $event)"
                  (edit)="openEditModal(item.state)"
                  (remove)="pendingDeleteState.set(item.state)"
                />
              </div>
            }
          }

          @if (showArchived() && archivedStates().length > 0) {
            <div class="space-y-2 rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().states.archivedLabel }}
              </p>
              @for (archived of archivedStates(); track archived.id) {
                <div class="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-primary)] px-3 py-2 text-xs">
                  <span class="truncate text-[var(--text-muted)]">{{ archived.name }}</span>
                  <button
                    type="button"
                    (click)="onRestoreState(archived.id)"
                    class="cursor-pointer font-mono text-[10px] font-bold text-[var(--accent-color)] hover:underline"
                  >
                    {{ i18n.t().states.restoreAction }}
                  </button>
                </div>
              }
            </div>
          }
        </div>

        <!-- Columna derecha: inspector de evolucion en vivo -->
        <div class="lg:col-span-7">
          @if (selectedItem(); as current) {
            <section class="bento-card sticky top-0 space-y-5 p-6">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 class="text-lg font-bold text-[var(--text-primary)]">{{ current.state.name }}</h2>
                  <p class="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
                    {{ current.state.minScale }} – {{ current.state.maxScale }}
                    @if (current.state.unit) {
                      <span> {{ current.state.unit }}</span>
                    }
                  </p>
                </div>

                <div class="w-56 shrink-0">
                  <app-segmented-tabs
                    [tabs]="rangeTabs"
                    [activeId]="chartRange()"
                    size="sm"
                    (selectTab)="onRangeChange($event)"
                  />
                </div>
              </div>

              <!-- 4 KPI tiles -->
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.t().states.todayValue }}</p>
                  <p class="mt-1 font-mono text-xl font-bold text-[var(--accent-color)]">
                    {{ current.entry?.value !== null && current.entry?.value !== undefined ? current.entry?.value : '—' }}
                  </p>
                </div>
                <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.t().analytics.avgLabel }}</p>
                  <p class="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
                    {{ filteredStats().average ?? '—' }}
                  </p>
                </div>
                <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">MIN – MAX</p>
                  <p class="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
                    {{ filteredStats().min ?? '—' }}–{{ filteredStats().max ?? '—' }}
                  </p>
                </div>
                <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{{ i18n.t().analytics.recordedDays }}</p>
                  <p class="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
                    {{ filteredStats().recordedDays }}d
                  </p>
                </div>
              </div>

              <!-- Grafico de evolucion -->
              <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                @if (filteredPoints().length === 0) {
                  <p class="py-10 text-center text-xs text-[var(--text-muted)]">
                    {{ i18n.t().analytics.noStatePoints }}
                  </p>
                } @else {
                  <app-state-evolution-chart
                    [points]="filteredPoints()"
                    [minScale]="current.state.minScale"
                    [maxScale]="current.state.maxScale"
                    [unit]="current.state.unit ?? ''"
                    [average]="filteredStats().average"
                  />
                }
              </div>

              <!-- Metas vinculadas -->
              @if (selectedSeries()?.linkedGoals?.length) {
                <div class="space-y-2 border-t-[1.5px] border-[var(--border-subtle)] pt-4">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {{ i18n.t().states.linkedGoals }}
                  </p>
                  <div class="space-y-2">
                    @for (goal of selectedSeries()!.linkedGoals; track goal.id) {
                      <div class="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg-primary)] px-3 py-2">
                        <span class="truncate text-xs font-semibold text-[var(--text-primary)]">{{ goal.title }}</span>
                        <div class="flex items-center gap-2">
                          <div class="h-2 w-24 overflow-hidden rounded-full bg-[rgba(238,227,225,0.12)]">
                            <div class="h-full rounded-full bg-[var(--accent-color)]" [style.width.%]="goal.overallProgress"></div>
                          </div>
                          <span class="w-9 text-right font-mono text-[10px] font-bold text-[var(--accent-color)]">{{ Math.round(goal.overallProgress) }}%</span>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }
            </section>
          } @else {
            <div class="bento-card flex min-h-[280px] items-center justify-center p-8 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().states.selectStateHint }}
            </div>
          }
        </div>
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
export class StatesPageComponent implements OnInit {
  private readonly stateGateway = inject(STATE_GATEWAY);
  private readonly analyticsGateway = inject(ANALYTICS_GATEWAY);
  readonly i18n = inject(I18nService);
  readonly Math = Math;

  readonly todayDate = formatDateKey(new Date());
  readonly selectedDate = signal(this.todayDate);
  readonly chartRange = signal<AnalyticsTimeRange>('30d');
  readonly rangeTabs: SegmentedTabItem[] = [
    { id: '7d', label: '7d' },
    { id: '30d', label: '30d' },
    { id: '90d', label: '90d' },
    { id: 'all', label: 'All' },
  ];

  readonly items = signal<StateDayItem[]>([]);
  readonly archivedStates = signal<StateDefinition[]>([]);
  readonly showArchived = signal(false);
  readonly seriesMap = signal<Map<string, StateAnalyticsSeries>>(new Map());
  readonly selectedStateId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly createOpen = signal(false);
  readonly formModalOpen = signal(false);
  readonly formSaving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly editingState = signal<StateDefinition | null>(null);
  readonly pendingDeleteState = signal<StateDefinition | null>(null);

  readonly loggedTodayCount = computed(
    () => this.items().filter((i) => i.entry !== null && i.entry.value !== null).length,
  );

  readonly selectedItem = computed(() => {
    const id = this.selectedStateId();
    const list = this.items();
    return (id ? list.find((i) => i.state.id === id) : list[0]) ?? list[0] ?? null;
  });

  readonly selectedSeries = computed(() => {
    const curr = this.selectedItem();
    if (!curr) return null;
    return this.seriesMap().get(curr.state.id) ?? null;
  });

  readonly filteredPoints = computed(() => {
    const series = this.selectedSeries();
    if (!series) return [];
    return filterStatePointsByRange(series.points, this.chartRange());
  });

  readonly filteredStats = computed(() => {
    const curr = this.selectedItem();
    return computeStateRangeStats(this.filteredPoints(), curr?.state.decimalPlaces ?? 0);
  });

  async ngOnInit(): Promise<void> {
    await this.reloadAll();
  }

  onRangeChange(id: string): void {
    if (id === '7d' || id === '30d' || id === '90d' || id === 'all') {
      this.chartRange.set(id);
    }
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

  async shiftDate(delta: number): Promise<void> {
    await this.onDateChange(addDays(this.selectedDate(), delta));
  }

  async onLogValue(stateId: string, value: number | null): Promise<void> {
    this.errorMessage.set(null);
    this.selectedStateId.set(stateId);
    try {
      const result = await this.stateGateway.logDay({
        stateId,
        date: this.selectedDate(),
        value,
      });
      this.items.set(result.items);
      await this.loadAnalytics();
    } catch (err) {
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
        });
      } else {
        await this.stateGateway.create({
          name: payload.name,
          minScale: payload.minScale,
          maxScale: payload.maxScale,
          decimalPlaces: payload.decimalPlaces,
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

  async onArchiveState(stateId: string): Promise<void> {
    await this.stateGateway.archive({ id: stateId });
    this.pendingDeleteState.set(null);
    await this.reloadAll();
  }

  async onDeleteStateForever(stateId: string): Promise<void> {
    await this.stateGateway.delete({ id: stateId });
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
    if (!this.selectedStateId() && result.items.length > 0) {
      this.selectedStateId.set(result.items[0]!.state.id);
    }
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
