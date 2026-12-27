import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import type {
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
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { GoalCardComponent } from './goal-card.component';
import { GoalDeleteModalComponent } from './goal-delete-modal.component';
import { GoalFormModalComponent, type GoalFormSubmitPayload } from './goal-form-modal.component';

type GoalFilter = 'ALL' | GoalStatus;

@Component({
  selector: 'app-goal-panel',
  standalone: true,
  imports: [LiquidCreateComponent, GoalCardComponent, GoalDeleteModalComponent, GoalFormModalComponent],
  host: { class: 'relative flex min-h-0 flex-1 flex-col overflow-hidden' },
  template: `
    <div class="flex shrink-0 items-center justify-between border-b-[1.5px] border-[var(--border-subtle)] px-3 py-2">
      <div class="flex flex-wrap gap-1">
        @for (filter of filters(); track filter.value) {
          <button
            type="button"
            (click)="activeFilter.set(filter.value)"
            [class.bg-[var(--surface-aux)]]="activeFilter() === filter.value"
            [class.text-[var(--text-primary)]]="activeFilter() === filter.value"
            class="cursor-pointer rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            {{ filter.label }}
          </button>
        }
      </div>
    </div>

    @if (errorMessage()) {
      <div class="mx-3 mt-2 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]">
        {{ errorMessage() }}
      </div>
    }

    <div class="flex flex-1 flex-col gap-4 overflow-y-auto p-4 pb-24">
      @if (filteredGoals().length === 0) {
        <p class="px-1 py-4 text-center text-xs text-[var(--text-muted)]">
          {{ i18n.t().goals.empty }}
        </p>
      } @else {
        @for (item of filteredGoals(); track item.goal.id) {
          <app-goal-card
            [item]="item"
            [fillHeight]="false"
            (edit)="openEditModal($event)"
            (remove)="pendingDeleteGoal.set($event.goal)"
            (toggleMilestone)="onToggleMilestone($event)"
            (transition)="onTransitionStatus($event)"
          />
        }
      }
    </div>

    <!-- Creacion liquida inline estilo bencho.dev/blocks/liq-create -->
    <app-liquid-create
      [open]="createOpen()"
      [title]="i18n.t().goals.newGoal"
      triggerTestId="goal-add-btn"
      (openChange)="onCreateToggle($event)"
    >
      @if (createOpen()) {
        <app-goal-form-modal
          [inline]="true"
          [todayDate]="todayDate()"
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
        [todayDate]="todayDate()"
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
export class GoalPanelComponent implements OnInit {
  private readonly goalGateway = inject(GOAL_GATEWAY);
  private readonly habitGateway = inject(HABIT_GATEWAY);
  private readonly stateGateway = inject(STATE_GATEWAY);
  readonly i18n = inject(I18nService);
  private readonly sound = inject(SoundEffectsService);

  readonly todayDate = input.required<string>();
  readonly catalogChanged = output<void>();
  readonly pulseChanged = output<void>();

  readonly goals = signal<GoalWithProgress[]>([]);
  readonly habits = signal<HabitDefinition[]>([]);
  readonly states = signal<StateDefinition[]>([]);
  readonly activeFilter = signal<GoalFilter>('ACTIVE');
  readonly createOpen = signal(false);
  readonly showFormModal = signal(false);
  readonly editingGoal = signal<GoalDefinition | null>(null);
  readonly pendingDeleteGoal = signal<GoalDefinition | null>(null);
  readonly formError = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly filters = computed((): Array<{ value: GoalFilter; label: string }> => {
    const t = this.i18n.t().goals;
    return [
      { value: 'ACTIVE', label: t.statusActive },
      { value: 'DRAFT', label: t.statusDraft },
      { value: 'COMPLETED', label: t.statusCompleted },
      { value: 'ALL', label: t.filterAll },
    ];
  });

  readonly filteredGoals = computed(() => {
    const filter = this.activeFilter();
    const list = this.goals();
    if (filter === 'ALL') {
      return list;
    }
    return list.filter((item) => item.goal.status === filter);
  });

  async ngOnInit(): Promise<void> {
    await this.loadData();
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
      this.errorMessage.set(this.formatError(err));
    }
  }

  onCreateToggle(open: boolean): void {
    this.editingGoal.set(null);
    this.formError.set(null);
    this.createOpen.set(open);
  }

  openCreateModal(): void {
    this.editingGoal.set(null);
    this.formError.set(null);
    this.createOpen.set(true);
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
      this.catalogChanged.emit();
    } catch (err) {
      this.sound.play('action.error');
      this.formError.set(this.formatError(err));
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
      this.pulseChanged.emit();
    } catch (err) {
      this.sound.play('action.error');
      this.errorMessage.set(this.formatError(err));
    }
  }

  async onTransitionStatus(event: { id: string; nextStatus: GoalStatus }): Promise<void> {
    try {
      this.errorMessage.set(null);
      const updated = await this.goalGateway.transitionStatus(event);
      if (updated.goal.status === 'COMPLETED') {
        this.sound.play('goal.completed');
      } else {
        this.sound.play('ui.select');
      }
      this.goals.update((list) =>
        list.map((item) => (item.goal.id === updated.goal.id ? updated : item)),
      );
      this.catalogChanged.emit();
    } catch (err) {
      this.sound.play('action.error');
      this.errorMessage.set(this.formatError(err));
    }
  }

  async onDeleteGoal(item: GoalWithProgress): Promise<void> {
    await this.confirmDeleteGoal(item.goal.id);
  }

  async confirmDeleteGoal(goalId: string): Promise<void> {
    try {
      this.errorMessage.set(null);
      await this.goalGateway.delete({ id: goalId });
      this.sound.play('entity.delete');
      this.pendingDeleteGoal.set(null);
      this.goals.update((list) => list.filter((g) => g.goal.id !== goalId));
      this.pulseChanged.emit();
      this.catalogChanged.emit();
    } catch (err) {
      this.errorMessage.set(this.formatError(err));
    }
  }

  private formatError(err: unknown): string {
    return err instanceof Error ? err.message : String(err);
  }
}
