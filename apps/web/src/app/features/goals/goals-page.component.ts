import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import {
  formatLocalDateKey,
  isGoalTransitionAllowed,
  type GoalComputationType,
  type GoalDefinition,
  type GoalSortMode,
  type GoalStatus,
  type GoalWithProgress,
  type HabitDefinition,
  type StateDefinition,
} from '@cadenze/shared';
import { GOAL_GATEWAY } from '../../core/gateways/goal.gateway';
import { HABIT_GATEWAY } from '../../core/gateways/habit.gateway';
import { STATE_GATEWAY } from '../../core/gateways/state.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { FilterSelectComponent, type FilterSelectOption } from '../../shared/ui/filter-select.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { PointerReorderController, mergeVisibleOrder } from '../../shared/ui/pointer-reorder.helper';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { GoalCardComponent } from './goal-card.component';
import { GoalCollectiveSummaryComponent } from './goal-collective-summary.component';
import { GoalDeleteModalComponent } from './goal-delete-modal.component';
import { GoalFormModalComponent, type GoalFormSubmitPayload } from './goal-form-modal.component';
import { sortGoalItems } from './goals-sort.helper';
import { KanbanPointerDragController } from './kanban-pointer-drag.controller';

type TypeFilter = 'ALL' | GoalComputationType;
type StatusFilter = 'ALL' | GoalStatus;
type ViewMode = 'board' | 'list';

const STATUS_COLUMNS: GoalStatus[] = ['DRAFT', 'ACTIVE', 'COMPLETED', 'ABANDONED'];

function todayKey(): string {
  return formatLocalDateKey(new Date());
}

@Component({
  selector: 'app-goals-page',
  standalone: true,
  imports: [
    FilterSelectComponent,
    GoalCardComponent,
    GoalCollectiveSummaryComponent,
    GoalDeleteModalComponent,
    GoalFormModalComponent,
    LiquidCreateComponent,
    SegmentedTabsComponent,
  ],
  host: { class: 'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-transparent' },
  template: `
    <!-- Studio Header: type tabs + floating-tag ORDEN dropdown + board/list toggle -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-4 bg-transparent px-5">
      <div class="w-[420px] max-w-full shrink-0">
        <app-segmented-tabs
          [tabs]="typeTabs()"
          [activeId]="typeFilter()"
          size="sm"
          (selectTab)="onTypeChange($event)"
        />
      </div>

      <div class="flex shrink-0 items-center gap-2.5">
        @if (viewMode() === 'list') {
          <app-filter-select
            [label]="i18n.t().ui.filterStatusLabel"
            [value]="statusFilter()"
            [options]="statusOptions()"
            testId="goals-status-select"
            (valueChange)="onStatusFilterChange($event)"
          />
        }

        <app-filter-select
          [label]="i18n.t().ui.filterSortLabel"
          [value]="sortMode()"
          [options]="sortOptions()"
          testId="goals-sort-select"
          (valueChange)="onSortModeChange($event)"
        />

        <div class="w-52 shrink-0">
          <app-segmented-tabs
            [tabs]="viewTabs()"
            [activeId]="viewMode()"
            size="sm"
            (selectTab)="onViewChange($event)"
          />
        </div>
      </div>
    </header>

    <div class="glass-canvas flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] p-6 pb-24">
      <div class="mx-auto max-w-[1600px] space-y-5">
        @if (errorMessage()) {
          <div class="glass-card rounded-xl px-4 py-2 text-xs text-[var(--text-primary)]">
            {{ errorMessage() }}
          </div>
        }

        <!-- Fixed full-width collective summary -->
        <app-goal-collective-summary
          [activeCount]="activeCount()"
          [draftCount]="draftCount()"
          [completedCount]="completedCount()"
          [abandonedCount]="abandonedCount()"
          [avgActiveProgress]="avgActiveProgress()"
          [nearestDeadlineDays]="nearestDeadlineDays()"
        />

        @if (viewMode() === 'board') {
          <!-- Kanban board driven purely by Pointer Events (zero OS drag ghost) -->
          <div #kanbanBoard class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            @for (status of columns; track status) {
              <section
                [attr.data-kanban-column]="status"
                class="glass-well flex min-h-[260px] flex-col rounded-2xl p-3.5 transition-colors duration-[180ms]"
                [style.border-color]="dragOverStatus() === status ? 'var(--accent-color)' : null"
                [class.ring-2]="dragOverStatus() === status"
                [class.ring-[var(--accent-color)]]="dragOverStatus() === status"
              >
                <header class="mb-3 flex items-center justify-between px-1">
                  <span class="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {{ columnLabel(status) }}
                  </span>
                  <span class="rounded-md bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-color)]">
                    {{ goalsByStatus(status).length }}
                  </span>
                </header>

                <div class="flex-1 space-y-3.5">
                  @for (item of goalsByStatus(status); track item.goal.id) {
                    <div
                      [attr.data-board-goal-id]="item.goal.id"
                      [attr.data-board-goal-status]="status"
                      (pointerdown)="onBoardCardPointerDown($event, item)"
                      class="cursor-grab active:cursor-grabbing"
                    >
                      <app-goal-card
                        [item]="item"
                        viewMode="board"
                        [dragging]="boardDraggingId() === item.goal.id"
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
          <!-- 2-column list view with live Pointer Events reordering -->
          @if (displayedListGoals().length === 0) {
            <div class="glass-card rounded-2xl p-12 text-center text-xs text-[var(--text-muted)]">
              {{ i18n.t().goals.empty }}
            </div>
          } @else {
            <div #goalsList class="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
              @for (item of displayedListGoals(); track item.goal.id) {
                <div
                  [attr.data-reorder-id]="item.goal.id"
                  (pointerdown)="onListCardPointerDown($event, item.goal.id)"
                  class="h-full cursor-grab active:cursor-grabbing"
                >
                  <app-goal-card
                    [item]="item"
                    viewMode="list"
                    [dragging]="listReorder.draggingId() === item.goal.id"
                    (edit)="openEditModal($event)"
                    (remove)="pendingDeleteGoal.set($event.goal)"
                    (toggleMilestone)="onToggleMilestone($event)"
                    (transition)="onTransitionStatus($event)"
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
      [title]="i18n.t().goals.newGoal"
      triggerTestId="goal-add-btn"
      panelWidthClass="w-[460px] max-w-[calc(100vw-2rem)]"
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
export class GoalsPageComponent implements OnInit, OnDestroy {
  @ViewChild('goalsList') private goalsListRef?: ElementRef<HTMLElement>;
  @ViewChild('kanbanBoard') private kanbanBoardRef?: ElementRef<HTMLElement>;

  private readonly goalGateway = inject(GOAL_GATEWAY);
  private readonly habitGateway = inject(HABIT_GATEWAY);
  private readonly stateGateway = inject(STATE_GATEWAY);
  private readonly userConfigStore = inject(UserConfigStoreService);
  readonly i18n = inject(I18nService);
  private readonly sound = inject(SoundEffectsService);
  readonly listReorder = new PointerReorderController();
  readonly boardDrag = new KanbanPointerDragController();

  readonly todayDate = todayKey();
  readonly columns = STATUS_COLUMNS;

  readonly goals = signal<GoalWithProgress[]>([]);
  readonly habits = signal<HabitDefinition[]>([]);
  readonly states = signal<StateDefinition[]>([]);
  readonly typeFilter = signal<TypeFilter>('ALL');
  readonly statusFilter = signal<StatusFilter>('ALL');
  readonly viewMode = signal<ViewMode>('list');

  readonly createOpen = signal(false);
  readonly showFormModal = signal(false);
  readonly editingGoal = signal<GoalDefinition | null>(null);
  readonly pendingDeleteGoal = signal<GoalDefinition | null>(null);
  readonly formError = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly boardDraggingId = this.boardDrag.draggingId;
  readonly dragOverStatus = this.boardDrag.dragOverStatus;

  readonly sortMode = computed<GoalSortMode>(
    () => this.userConfigStore.config()?.goalsSortMode ?? 'CUSTOM',
  );

  readonly customOrder = computed<string[]>(
    () => this.userConfigStore.config()?.goalsCustomOrder ?? [],
  );

  readonly typeTabs = computed((): SegmentedTabItem[] => {
    const t = this.i18n.t().goals;
    return [
      { id: 'ALL', label: t.allTypes },
      { id: 'MILESTONES', label: t.typeMilestones },
      { id: 'HABIT_ACCUMULATION', label: t.typeHabit },
      { id: 'STATE_TRACKING', label: t.typeState },
    ];
  });

  readonly viewTabs = computed((): SegmentedTabItem[] => [
    { id: 'board', label: this.i18n.t().goals.boardView },
    { id: 'list', label: this.i18n.t().goals.listView },
  ]);

  readonly statusOptions = computed((): FilterSelectOption[] => {
    const t = this.i18n.t().goals;
    return [
      { value: 'ALL', label: t.filterAll },
      { value: 'DRAFT', label: t.statusDraft },
      { value: 'ACTIVE', label: t.statusActive },
      { value: 'COMPLETED', label: t.statusCompleted },
      { value: 'ABANDONED', label: t.statusAbandoned },
    ];
  });

  readonly sortOptions = computed((): FilterSelectOption[] => {
    const t = this.i18n.t().goals;
    return [
      { value: 'PROGRESS_DESC', label: t.sortProgressDesc },
      { value: 'PROGRESS_ASC', label: t.sortProgressAsc },
      { value: 'DEADLINE_ASC', label: t.sortDeadlineAsc },
      { value: 'CUSTOM', label: t.sortCustom },
    ];
  });

  readonly filteredGoals = computed(() => {
    const tf = this.typeFilter();
    const list = this.goals();
    if (tf === 'ALL') return list;
    return list.filter((g) => g.goal.computationType === tf);
  });

  readonly sortedGoals = computed(() =>
    sortGoalItems(this.filteredGoals(), this.sortMode(), this.customOrder()),
  );

  readonly listFilteredGoals = computed(() => {
    const sf = this.statusFilter();
    const list = this.sortedGoals();
    if (sf === 'ALL') return list;
    return list.filter((g) => g.goal.status === sf);
  });

  readonly displayedListGoals = computed(() => {
    const live = this.listReorder.liveOrder();
    const base = this.listFilteredGoals();
    if (!live) return base;
    const byId = new Map(base.map((item) => [item.goal.id, item]));
    return live.map((id) => byId.get(id)).filter((item): item is GoalWithProgress => Boolean(item));
  });

  readonly activeCount = computed(
    () => this.filteredGoals().filter((g) => g.goal.status === 'ACTIVE').length,
  );
  readonly draftCount = computed(
    () => this.filteredGoals().filter((g) => g.goal.status === 'DRAFT').length,
  );
  readonly completedCount = computed(
    () => this.filteredGoals().filter((g) => g.goal.status === 'COMPLETED').length,
  );
  readonly abandonedCount = computed(
    () => this.filteredGoals().filter((g) => g.goal.status === 'ABANDONED').length,
  );

  readonly avgActiveProgress = computed(() => {
    const active = this.filteredGoals().filter((g) => g.goal.status === 'ACTIVE');
    if (active.length === 0) return 0;
    return Math.round(active.reduce((s, g) => s + g.overallProgress, 0) / active.length);
  });

  readonly nearestDeadlineDays = computed((): number | null => {
    const active = this.filteredGoals().filter((g) => g.goal.status === 'ACTIVE');
    if (active.length === 0) return null;
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const deltas = active
      .map((g) => {
        const due = g.goal.deadline ?? g.periodProgress?.periodEnd;
        if (!due) return Number.POSITIVE_INFINITY;
        const [y, m, d] = due.split('-').map(Number);
        if (!y || !m || !d) return Number.POSITIVE_INFINITY;
        return Math.round((Date.UTC(y, m - 1, d) - todayUtc) / 86_400_000);
      })
      .filter((n) => Number.isFinite(n));
    return deltas.length ? Math.min(...deltas) : null;
  });

  async ngOnInit(): Promise<void> {
    if (!this.userConfigStore.config()) {
      try {
        await this.userConfigStore.load();
      } catch {
        // Fallback to defaults if config unavailable
      }
    }
    await this.loadData();
  }

  ngOnDestroy(): void {
    this.listReorder.destroy();
    this.stopBoardDrag();
  }

  onTypeChange(id: string): void {
    if (id === 'ALL' || id === 'MILESTONES' || id === 'HABIT_ACCUMULATION' || id === 'STATE_TRACKING') {
      this.typeFilter.set(id);
    }
  }

  onStatusFilterChange(value: string): void {
    if (
      value === 'ALL' ||
      value === 'DRAFT' ||
      value === 'ACTIVE' ||
      value === 'COMPLETED' ||
      value === 'ABANDONED'
    ) {
      this.statusFilter.set(value);
    }
  }

  onViewChange(id: string): void {
    if (id === 'board' || id === 'list') {
      this.viewMode.set(id);
    }
  }

  async onSortModeChange(value: string): Promise<void> {
    if (
      value !== 'PROGRESS_DESC' &&
      value !== 'PROGRESS_ASC' &&
      value !== 'DEADLINE_ASC' &&
      value !== 'CUSTOM'
    ) {
      return;
    }
    try {
      await this.userConfigStore.update({ goalsSortMode: value });
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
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
    return this.sortedGoals().filter((g) => g.goal.status === status);
  }

  onListCardPointerDown(event: PointerEvent, goalId: string): void {
    const visibleIds = this.listFilteredGoals().map((g) => g.goal.id);
    this.listReorder.start(
      event,
      goalId,
      visibleIds,
      this.goalsListRef?.nativeElement,
      (nextVisible) => {
        void this.commitGoalOrder(nextVisible);
      },
      {
        onDragStart: () => this.sound.play('drag.start'),
        onDragEnd: () => this.sound.play('drag.drop'),
      },
    );
  }

  isValidBoardTransition(item: GoalWithProgress, nextStatus: GoalStatus): boolean {
    if (item.goal.status === nextStatus) return false;
    return isGoalTransitionAllowed(item.goal.status, nextStatus, item.overallProgress);
  }

  onBoardCardPointerDown(event: PointerEvent, item: GoalWithProgress): void {
    this.boardDrag.start(event, item, this.kanbanBoardRef?.nativeElement, {
      isValidTransition: (target, nextStatus) => this.isValidBoardTransition(target, nextStatus),
      onDragStart: () => this.sound.play('drag.start'),
      onDragEnd: () => this.sound.play('drag.drop'),
      onMoveToStatus: (goalId, nextStatus) => {
        void this.onTransitionStatus({ id: goalId, nextStatus });
      },
      onReorderWithinColumn: (status, draggedId, targetId) => {
        const columnIds = this.goalsByStatus(status).map((g) => g.goal.id);
        const fromIdx = columnIds.indexOf(draggedId);
        const toIdx = columnIds.indexOf(targetId);
        if (fromIdx === -1 || toIdx === -1) return;
        const reordered = [...columnIds];
        const [moved] = reordered.splice(fromIdx, 1);
        reordered.splice(toIdx, 0, moved!);
        void this.commitGoalOrder(reordered);
      },
    });
  }

  private stopBoardDrag(): void {
    this.boardDrag.destroy();
  }

  private async commitGoalOrder(reorderedVisibleIds: string[]): Promise<void> {
    const nextOrder = mergeVisibleOrder(
      this.goals().map((g) => g.goal.id),
      this.customOrder(),
      reorderedVisibleIds,
    );
    try {
      await this.userConfigStore.update({
        goalsSortMode: 'CUSTOM',
        goalsCustomOrder: nextOrder,
      });
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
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
        this.sound.play('entity.create');
      } else {
        await this.goalGateway.update(payload.data);
      }
      this.closeFormModal();
      await this.loadData();
    } catch (err) {
      this.sound.play('action.error');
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
      const prevStatus = this.goals().find((g) => g.goal.id === event.goalId)?.goal.status;
      const updated = await this.goalGateway.toggleMilestone(event);
      if (updated.goal.status === 'COMPLETED' && prevStatus !== 'COMPLETED') {
        this.sound.play('goal.completed');
      } else {
        this.sound.play(event.completed ? 'goal.milestoneCheck' : 'goal.milestoneUncheck');
      }
      this.goals.update((list) =>
        list.map((item) => (item.goal.id === updated.goal.id ? updated : item)),
      );
    } catch (err) {
      this.sound.play('action.error');
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  async onTransitionStatus(event: { id: string; nextStatus: GoalStatus }): Promise<void> {
    try {
      this.errorMessage.set(null);
      const updated = await this.goalGateway.transitionStatus(event);
      this.sound.play(updated.goal.status === 'COMPLETED' ? 'goal.completed' : 'ui.select');
      this.goals.update((list) =>
        list.map((item) => (item.goal.id === updated.goal.id ? updated : item)),
      );
    } catch (err) {
      this.sound.play('action.error');
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }

  async confirmDeleteGoal(goalId: string): Promise<void> {
    try {
      this.errorMessage.set(null);
      await this.goalGateway.delete({ id: goalId });
      this.sound.play('entity.delete');
      this.pendingDeleteGoal.set(null);
      this.goals.update((list) => list.filter((g) => g.goal.id !== goalId));
    } catch (err) {
      this.sound.play('action.error');
      this.errorMessage.set(err instanceof Error ? err.message : String(err));
    }
  }
}
