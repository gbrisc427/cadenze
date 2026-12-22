import { Component, OnInit, computed, inject, signal } from '@angular/core';
import type {
  GoalComputationType,
  GoalDefinition,
  GoalStatus,
  GoalWithProgress,
  HabitDefinition,
  StateDefinition,
} from '@cadenze/shared';
import { GOAL_GATEWAY } from '../../core/gateways/goal.gateway';
import { HABIT_GATEWAY } from '../../core/gateways/habit.gateway';
import { STATE_GATEWAY } from '../../core/gateways/state.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { GoalCardComponent } from './goal-card.component';
import { GoalDeleteModalComponent } from './goal-delete-modal.component';
import { GoalFormModalComponent, type GoalFormSubmitPayload } from './goal-form-modal.component';

type TypeFilter = 'ALL' | GoalComputationType;
type ViewMode = 'board' | 'list';

const STATUS_COLUMNS: GoalStatus[] = ['ACTIVE', 'DRAFT', 'COMPLETED', 'ABANDONED'];

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-goals-page',
  standalone: true,
  imports: [
    GoalCardComponent,
    GoalDeleteModalComponent,
    GoalFormModalComponent,
    LineIconComponent,
    LiquidCreateComponent,
    SegmentedTabsComponent,
  ],
  host: { class: 'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-sidebar)]' },
  template: `
    <!-- Studio Header -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-[var(--bg-sidebar)] px-5">
      <div class="flex min-w-0 items-center gap-3 font-mono text-[11px]">
        <div class="flex items-center gap-2 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1">
          <span class="text-[var(--text-muted)]">{{ i18n.t().goals.avgProgress }}</span>
          <strong class="text-[var(--accent-color)]">{{ avgActiveProgress() }}%</strong>
        </div>
        @if (nearestDeadlineDays() !== null) {
          <div class="hidden items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 sm:flex">
            <app-line-icon name="calendar" [size]="12" />
            <span class="text-[var(--text-muted)]">{{ i18n.t().goals.nearestDeadline }}:</span>
            <strong class="text-[var(--text-primary)]">{{ nearestDeadlineDays() }}d</strong>
          </div>
        }
      </div>

      <div class="flex items-center gap-3">
        <!-- Filtro por mecanismo de computo -->
        <div class="hidden items-center gap-1 md:flex">
          @for (f of typeFilters(); track f.value) {
            <button
              type="button"
              (click)="typeFilter.set(f.value)"
              [style.background-color]="typeFilter() === f.value ? 'var(--surface-aux)' : 'transparent'"
              [style.color]="typeFilter() === f.value ? 'var(--text-primary)' : 'var(--text-muted)'"
              class="cursor-pointer rounded-lg px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors hover:text-[var(--text-primary)]"
            >
              {{ f.label }}
            </button>
          }
        </div>

        <div class="w-44 shrink-0">
          <app-segmented-tabs
            [tabs]="viewTabs()"
            [activeId]="viewMode()"
            size="sm"
            (selectTab)="onViewChange($event)"
          />
        </div>
      </div>
    </header>

    @if (errorMessage()) {
      <div class="mx-6 mt-3 rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs text-[var(--text-primary)]">
        {{ errorMessage() }}
      </div>
    }

    <div class="flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-6 pb-24">
      @if (viewMode() === 'board') {
        <!-- Tablero Kanban con Drag & Drop -->
        <div class="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          @for (status of columns; track status) {
            <section
              (dragover)="onDragOver($event, status)"
              (dragleave)="onDragLeave(status)"
              (drop)="onDropOnColumn(status)"
              class="flex min-h-[260px] flex-col rounded-2xl border-[1.5px] bg-[var(--bg-sidebar)]/60 p-3.5 transition-colors duration-[180ms]"
              [style.border-color]="dragOverStatus() === status ? 'var(--accent-color)' : 'var(--border-subtle)'"
            >
              <header class="mb-3 flex items-center justify-between px-1">
                <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ columnLabel(status) }}
                </span>
                <span class="rounded-md bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-color)]">
                  {{ goalsByStatus(status).length }}
                </span>
              </header>

              <div class="flex-1 space-y-4">
                @for (item of goalsByStatus(status); track item.goal.id) {
                  <div
                    draggable="true"
                    (dragstart)="onDragStart(item.goal)"
                    (dragend)="onDragEnd()"
                    class="cursor-grab active:cursor-grabbing"
                  >
                    <app-goal-card
                      [item]="item"
                      (edit)="openEditModal($event)"
                      (remove)="pendingDeleteGoal.set($event.goal)"
                      (toggleMilestone)="onToggleMilestone($event)"
                      (transition)="onTransitionStatus($event)"
                    />
                  </div>
                }
              </div>
            </section>
          }
        </div>
      } @else {
        <!-- Vista de lista ordenada por fecha limite -->
        <div class="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2">
          @if (filteredGoalsSorted().length === 0) {
            <div class="col-span-full rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().goals.empty }}
            </div>
          } @else {
            @for (item of filteredGoalsSorted(); track item.goal.id) {
              <app-goal-card
                [item]="item"
                (edit)="openEditModal($event)"
                (remove)="pendingDeleteGoal.set($event.goal)"
                (toggleMilestone)="onToggleMilestone($event)"
                (transition)="onTransitionStatus($event)"
              />
            }
          }
        </div>
      }
    </div>

    <!-- Creacion liquida inline -->
    <app-liquid-create
      [open]="createOpen()"
      [title]="i18n.t().goals.newGoal"
      triggerTestId="goal-add-btn"
      panelWidthClass="w-[360px] max-w-[calc(100vw-2rem)]"
      (openChange)="onCreateToggle($event)"
    >
      @if (createOpen()) {
        <app-goal-form-modal
          [inline]="true"
          [todayDate]="todayDate"
          [habits]="habits()"
          [states]="states()"
          [externalError]="formError()"
          (submitGoal)="onSaveGoal($event)"
          (cancel)="createOpen.set(false)"
        />
      }
    </app-liquid-create>

    @if (showFormModal()) {
      <app-goal-form-modal
        [initialGoal]="editingGoal()"
        [todayDate]="todayDate"
        [habits]="habits()"
        [states]="states()"
        [externalError]="formError()"
        (submitGoal)="onSaveGoal($event)"
        (cancel)="closeFormModal()"
      />
    }

    @if (pendingDeleteGoal(); as target) {
      <app-goal-delete-modal
        [goal]="target"
        (deleteForever)="confirmDeleteGoal(target.id)"
        (cancel)="pendingDeleteGoal.set(null)"
      />
    }
  `,
})
export class GoalsPageComponent implements OnInit {
  private readonly goalGateway = inject(GOAL_GATEWAY);
  private readonly habitGateway = inject(HABIT_GATEWAY);
  private readonly stateGateway = inject(STATE_GATEWAY);
  readonly i18n = inject(I18nService);

  readonly todayDate = todayKey();
  readonly columns = STATUS_COLUMNS;

  readonly goals = signal<GoalWithProgress[]>([]);
  readonly habits = signal<HabitDefinition[]>([]);
  readonly states = signal<StateDefinition[]>([]);
  readonly typeFilter = signal<TypeFilter>('ALL');
  readonly viewMode = signal<ViewMode>('board');

  readonly createOpen = signal(false);
  readonly showFormModal = signal(false);
  readonly editingGoal = signal<GoalDefinition | null>(null);
  readonly pendingDeleteGoal = signal<GoalDefinition | null>(null);
  readonly formError = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly dragOverStatus = signal<GoalStatus | null>(null);
  private draggedGoal: GoalDefinition | null = null;

  readonly viewTabs = computed((): SegmentedTabItem[] => [
    { id: 'board', label: this.i18n.t().goals.boardView },
    { id: 'list', label: this.i18n.t().goals.listView },
  ]);

  readonly typeFilters = computed((): Array<{ value: TypeFilter; label: string }> => {
    const t = this.i18n.t().goals;
    return [
      { value: 'ALL', label: t.allTypes },
      { value: 'MILESTONES', label: t.typeMilestones },
      { value: 'HABIT_ACCUMULATION', label: t.typeHabit },
      { value: 'STATE_TRACKING', label: t.typeState },
    ];
  });

  readonly filteredGoals = computed(() => {
    const tf = this.typeFilter();
    const list = this.goals();
    if (tf === 'ALL') return list;
    return list.filter((g) => g.goal.computationType === tf);
  });

  readonly filteredGoalsSorted = computed(() =>
    [...this.filteredGoals()].sort((a, b) => a.goal.deadline.localeCompare(b.goal.deadline)),
  );

  readonly avgActiveProgress = computed(() => {
    const active = this.goals().filter((g) => g.goal.status === 'ACTIVE');
    if (active.length === 0) return 0;
    return Math.round(active.reduce((s, g) => s + g.overallProgress, 0) / active.length);
  });

  readonly nearestDeadlineDays = computed((): number | null => {
    const active = this.goals().filter((g) => g.goal.status === 'ACTIVE');
    if (active.length === 0) return null;
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const deltas = active
      .map((g) => {
        const [y, m, d] = g.goal.deadline.split('-').map(Number);
        if (!y || !m || !d) return Number.POSITIVE_INFINITY;
        return Math.round((Date.UTC(y, m - 1, d) - todayUtc) / 86_400_000);
      })
      .filter((n) => Number.isFinite(n));
    return deltas.length ? Math.min(...deltas) : null;
  });

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  onViewChange(id: string): void {
    if (id === 'board' || id === 'list') {
      this.viewMode.set(id);
    }
  }

  columnLabel(status: GoalStatus): string {
    const t = this.i18n.t().goals;
    switch (status) {
      case 'ACTIVE':
        return t.statusActive;
      case 'DRAFT':
        return t.statusDraft;
      case 'COMPLETED':
        return t.statusCompleted;
      case 'ABANDONED':
        return t.statusAbandoned;
    }
  }

  goalsByStatus(status: GoalStatus): GoalWithProgress[] {
    return this.filteredGoals().filter((g) => g.goal.status === status);
  }

  onDragStart(goal: GoalDefinition): void {
    this.draggedGoal = goal;
  }

  onDragEnd(): void {
    this.draggedGoal = null;
    this.dragOverStatus.set(null);
  }

  onDragOver(event: DragEvent, status: GoalStatus): void {
    if (!this.draggedGoal || this.draggedGoal.status === status) return;
    event.preventDefault();
    this.dragOverStatus.set(status);
  }

  onDragLeave(status: GoalStatus): void {
    if (this.dragOverStatus() === status) {
      this.dragOverStatus.set(null);
    }
  }

  async onDropOnColumn(targetStatus: GoalStatus): Promise<void> {
    const goal = this.draggedGoal;
    this.draggedGoal = null;
    this.dragOverStatus.set(null);
    if (!goal || goal.status === targetStatus) return;
    await this.onTransitionStatus({ id: goal.id, nextStatus: targetStatus });
  }

  async loadData(): Promise<void> {
    try {
      this.errorMessage.set(null);
      const [goals, habits, states] = await Promise.all([
        this.goalGateway.list(),
        this.habitGateway.list({ includeArchived: false }),
        this.stateGateway.list({ includeArchived: false }),
      ]);
      this.goals.set(goals);
      this.habits.set(habits);
      this.states.set(states);
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  onCreateToggle(open: boolean): void {
    this.editingGoal.set(null);
    this.formError.set(null);
    this.createOpen.set(open);
  }

  openEditModal(item: GoalWithProgress): void {
    this.createOpen.set(false);
    this.editingGoal.set(item.goal);
    this.formError.set(null);
    this.showFormModal.set(true);
  }

  closeFormModal(): void {
    this.createOpen.set(false);
    this.showFormModal.set(false);
    this.editingGoal.set(null);
    this.formError.set(null);
  }

  async onSaveGoal(payload: GoalFormSubmitPayload): Promise<void> {
    try {
      this.formError.set(null);
      if (payload.mode === 'create') {
        await this.goalGateway.create(payload.data);
      } else {
        await this.goalGateway.update(payload.data);
      }
      this.closeFormModal();
      await this.loadData();
    } catch (err) {
      this.formError.set(err instanceof Error ? err.message : String(err));
    }
  }

  async onToggleMilestone(event: {
    goalId: string;
    milestoneId: string;
    completed: boolean;
  }): Promise<void> {
    try {
      this.errorMessage.set(null);
      const updated = await this.goalGateway.toggleMilestone(event);
      this.goals.update((list) =>
        list.map((item) => (item.goal.id === updated.goal.id ? updated : item)),
      );
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  async onTransitionStatus(event: { id: string; nextStatus: GoalStatus }): Promise<void> {
    try {
      this.errorMessage.set(null);
      const updated = await this.goalGateway.transitionStatus(event);
      this.goals.update((list) =>
        list.map((item) => (item.goal.id === updated.goal.id ? updated : item)),
      );
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  async confirmDeleteGoal(goalId: string): Promise<void> {
    try {
      this.errorMessage.set(null);
      await this.goalGateway.delete({ id: goalId });
      this.pendingDeleteGoal.set(null);
      this.goals.update((list) => list.filter((g) => g.goal.id !== goalId));
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }
}
