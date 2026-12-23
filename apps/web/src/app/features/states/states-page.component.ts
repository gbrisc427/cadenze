import { Component, OnInit, computed, inject, signal } from '@angular/core';
import type {
  StateAnalyticsSeries,
  StateChartRange,
  StateDayItem,
  StateDefinition,
  StateGlobalChartFilter,
} from '@cadenze/shared';
import { ANALYTICS_GATEWAY } from '../../core/gateways/analytics.gateway';
import { STATE_GATEWAY } from '../../core/gateways/state.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { RollingNumberComponent } from '../../shared/ui/rolling-number.component';
import { StateCardComponent } from './state-card.component';
import { StateDeleteModalComponent } from './state-delete-modal.component';
import { StateFormModalComponent, type StateFormPayload } from './state-form-modal.component';
import { addDaysUtc, resolveEffectiveStateChartRange } from './states-chart.helper';

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-states-page',
  standalone: true,
  imports: [
    LineIconComponent,
    LiquidCreateComponent,
    RollingNumberComponent,
    StateCardComponent,
    StateDeleteModalComponent,
    StateFormModalComponent,
  ],
  host: { class: 'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-sidebar)]' },
  template: `
    <!-- Studio Header: active states + logged today + archived + global range filter + calendar -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-[var(--bg-sidebar)] px-5">
      <div class="flex min-w-0 items-center gap-3">
        <!-- Active states count -->
        <span class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 font-mono text-[11px]">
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
        <span class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 font-mono text-[11px] text-[var(--text-muted)]">
          <span>{{ i18n.t().states.recordedToday }}</span>
          <strong class="inline-flex items-baseline text-[var(--accent-color)]"><app-rolling-number [value]="loggedTodayCount()" />/<app-rolling-number [value]="items().length" /></strong>
        </span>

        @if (archivedStates().length > 0) {
          <button
            type="button"
            (click)="showArchived.set(!showArchived())"
            class="h-8 shrink-0 cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
            [class.border-[var(--accent-color)]]="showArchived()"
            [class.text-[var(--accent-color)]]="showArchived()"
          >
            {{ i18n.t().states.archivedLabel }} ({{ archivedStates().length }})
          </button>
        }
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <!-- Global chart range filter (same dynamic as /habits) -->
        <select
          data-testid="states-global-chart-filter"
          [value]="globalChartFilter()"
          (change)="onGlobalChartFilterChange($any($event.target).value)"
          class="h-8 cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
        >
          <option value="WEEK">{{ i18n.t().states.rangeWeek }}</option>
          <option value="MONTH">{{ i18n.t().states.rangeMonth }}</option>
          <option value="YEAR">{{ i18n.t().states.rangeYear }}</option>
          <option value="CUSTOM">{{ i18n.t().states.rangeCustom }}</option>
        </select>

        <!-- Calendar / retroactive date navigator -->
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

    <!-- Main body: NO collective summary card, 1 wider/taller card per row -->
    <div class="flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-6 pb-24">
      <div class="mx-auto max-w-6xl space-y-5">
        @if (errorMessage()) {
          <div class="rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs text-[var(--text-primary)]">
            {{ errorMessage() }}
          </div>
        }

        @if (showArchived()) {
          @if (archivedStates().length === 0) {
            <div class="rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().states.empty }}
            </div>
          } @else {
            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (archived of archivedStates(); track archived.id) {
                <div class="flex items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3.5">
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
                    class="cursor-pointer rounded-lg border-[1.5px] border-[var(--accent-color)]/60 bg-[var(--bg-primary)] px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--accent-color)] hover:bg-[var(--accent-color)] hover:text-[var(--bg-primary)]"
                  >
                    {{ i18n.t().states.restoreAction }}
                  </button>
                </div>
              }
            </div>
          }
        } @else {
          @if (items().length === 0) {
            <div class="rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-12 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().states.empty }}
            </div>
          } @else {
            <div class="space-y-5">
              @for (item of items(); track item.state.id) {
                <app-state-card
                  [item]="item"
                  [series]="getStateSeries(item.state.id)"
                  [chartRange]="effectiveRangeFor(item.state)"
                  [selectedDate]="selectedDate()"
                  [todayDate]="todayDate"
                  (changeValue)="onLogValue(item.state.id, $event)"
                  (selectDate)="onDateChange($event)"
                  (edit)="openEditModal(item.state)"
                  (remove)="pendingDeleteState.set(item.state)"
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
  private readonly userConfigStore = inject(UserConfigStoreService);
  readonly i18n = inject(I18nService);

  readonly todayDate = formatDateKey(new Date());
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

  readonly loggedTodayCount = computed(
    () => this.items().filter((i) => i.entry !== null && i.entry.value !== null).length,
  );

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

  async shiftDate(delta: number): Promise<void> {
    await this.onDateChange(addDaysUtc(this.selectedDate(), delta));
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
