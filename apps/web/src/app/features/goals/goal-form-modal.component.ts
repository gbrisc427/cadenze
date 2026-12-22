import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import type {
  GoalComputationType,
  GoalCreateRequest,
  GoalDefinition,
  GoalMilestoneInput,
  GoalTargetDirection,
  GoalUpdateRequest,
  HabitDefinition,
  StateDefinition,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';

export type GoalFormSubmitPayload =
  | { mode: 'create'; data: GoalCreateRequest }
  | { mode: 'update'; data: GoalUpdateRequest };

interface EditableMilestone {
  id?: string;
  title: string;
  completed: boolean;
}

@Component({
  selector: 'app-goal-form-modal',
  standalone: true,
  template: `
    @if (inline()) {
      <form novalidate (submit)="onSubmit($event)" class="space-y-3">
        <div>
          <label class="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
            {{ i18n.t().goals.titleLabel }}
          </label>
          <input
            type="text"
            [value]="title()"
            (input)="title.set($any($event.target).value)"
            [placeholder]="i18n.t().goals.titlePlaceholder"
            class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
          />
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              {{ i18n.t().goals.startDateLabel }}
            </label>
            <input
              type="date"
              [value]="startDate()"
              (input)="startDate.set($any($event.target).value)"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 font-mono text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
            />
          </div>

          <div>
            <label class="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              {{ i18n.t().goals.deadlineLabel }} *
            </label>
            <input
              type="date"
              [value]="deadline()"
              (input)="deadline.set($any($event.target).value)"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 font-mono text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label class="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
            {{ i18n.t().goals.computationLabel }}
          </label>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              (click)="computationType.set('MILESTONES')"
              [class.border-[var(--accent-color)]]="computationType() === 'MILESTONES'"
              [class.text-[var(--accent-color)]]="computationType() === 'MILESTONES'"
              class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-1.5 py-1.5 text-[11px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              {{ i18n.t().goals.typeMilestones }}
            </button>
            <button
              type="button"
              (click)="computationType.set('HABIT_ACCUMULATION')"
              [class.border-[var(--accent-color)]]="computationType() === 'HABIT_ACCUMULATION'"
              [class.text-[var(--accent-color)]]="computationType() === 'HABIT_ACCUMULATION'"
              class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-1.5 py-1.5 text-[11px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              {{ i18n.t().goals.typeHabit }}
            </button>
            <button
              type="button"
              (click)="computationType.set('STATE_TRACKING')"
              [class.border-[var(--accent-color)]]="computationType() === 'STATE_TRACKING'"
              [class.text-[var(--accent-color)]]="computationType() === 'STATE_TRACKING'"
              class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-1.5 py-1.5 text-[11px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              {{ i18n.t().goals.typeState }}
            </button>
          </div>
        </div>

        @if (computationType() === 'MILESTONES') {
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().goals.milestonesLabel }}</label>
              <button
                type="button"
                (click)="addMilestoneRow()"
                class="cursor-pointer rounded px-2 py-0.5 text-[11px] font-bold text-[var(--accent-color)] hover:bg-[var(--accent-color)]/10"
              >
                {{ i18n.t().goals.addMilestone }}
              </button>
            </div>
            @for (m of milestones(); track $index) {
              <div class="flex items-center gap-1.5">
                <input
                  type="text"
                  [value]="m.title"
                  (input)="updateMilestoneTitle($index, $any($event.target).value)"
                  [placeholder]="i18n.t().goals.milestonePlaceholder"
                  class="flex-1 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                />
                <button
                  type="button"
                  (click)="removeMilestoneRow($index)"
                  class="cursor-pointer rounded p-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]"
                >
                  ✕
                </button>
              </div>
            }
          </div>
        }

        @if (computationType() === 'HABIT_ACCUMULATION') {
          <div class="space-y-2">
            @if (habits().length === 0) {
              <p class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.noHabitsAvailable }}
              </p>
            } @else {
              <select
                [value]="linkedHabitId()"
                (change)="linkedHabitId.set($any($event.target).value)"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
              >
                @for (habit of habits(); track habit.id) {
                  <option [value]="habit.id">{{ habit.name }}</option>
                }
              </select>
              <input
                type="number"
                min="1"
                step="1"
                [value]="targetMetricValue()"
                (input)="targetMetricValue.set($any($event.target).value)"
                [placeholder]="i18n.t().goals.targetValueLabel"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
              />
            }
          </div>
        }

        @if (computationType() === 'STATE_TRACKING') {
          <div class="space-y-2">
            @if (states().length === 0) {
              <p class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.noStatesAvailable }}
              </p>
            } @else {
              <select
                [value]="linkedStateId()"
                (change)="linkedStateId.set($any($event.target).value)"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
              >
                @for (state of states(); track state.id) {
                  <option [value]="state.id">{{ state.name }} ({{ state.minScale }}–{{ state.maxScale }})</option>
                }
              </select>
              <div class="grid grid-cols-2 gap-2">
                <select
                  [value]="targetDirection()"
                  (change)="targetDirection.set($any($event.target).value)"
                  class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                >
                  <option value="AT_LEAST">{{ i18n.t().goals.directionAtLeast }}</option>
                  <option value="AT_MOST">{{ i18n.t().goals.directionAtMost }}</option>
                </select>
                <input
                  type="number"
                  [attr.step]="selectedStateStep()"
                  [value]="targetMetricValue()"
                  (input)="targetMetricValue.set($any($event.target).value)"
                  class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                />
              </div>
            }
          </div>
        }

        @if (displayError()) {
          <p class="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]">
            {{ displayError() }}
          </p>
        }

        <div class="flex justify-end gap-2 pt-1">
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().goals.cancel }}
          </button>
          <button
            type="submit"
            class="cursor-pointer rounded-lg bg-[var(--accent-color)] px-3.5 py-1.5 text-xs font-bold text-[var(--bg-primary)] hover:opacity-90"
          >
            {{ i18n.t().goals.save }}
          </button>
        </div>
      </form>
    } @else {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
        (click)="cancel.emit()"
      >
        <div
          class="flex max-h-[90vh] w-full max-w-md flex-col rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-sidebar)] shadow-2xl"
          (click)="$event.stopPropagation()"
        >
          <div class="flex shrink-0 items-center justify-between border-b-[1.5px] border-[var(--border-subtle)] px-5 py-3.5">
            <h3 class="text-sm font-bold text-[var(--text-primary)]">
              {{ initialGoal() ? i18n.t().goals.editGoal : i18n.t().goals.newGoal }}
            </h3>
            <button
              type="button"
              (click)="cancel.emit()"
              class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              ✕
            </button>
          </div>

          <form novalidate (submit)="onSubmit($event)" class="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
            <div>
              <label class="mb-1 block text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.titleLabel }}
              </label>
              <input
                type="text"
                [value]="title()"
                (input)="title.set($any($event.target).value)"
                [placeholder]="i18n.t().goals.titlePlaceholder"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.descriptionLabel }}
              </label>
              <textarea
                rows="2"
                [value]="description()"
                (input)="description.set($any($event.target).value)"
                [placeholder]="i18n.t().goals.descriptionPlaceholder"
                class="w-full resize-none rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
              ></textarea>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs text-[var(--text-muted)]">
                  {{ i18n.t().goals.startDateLabel }}
                </label>
                <input
                  type="date"
                  [value]="startDate()"
                  (input)="startDate.set($any($event.target).value)"
                  class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs text-[var(--text-muted)]">
                  {{ i18n.t().goals.deadlineLabel }} *
                </label>
                <input
                  type="date"
                  [value]="deadline()"
                  (input)="deadline.set($any($event.target).value)"
                  class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label class="mb-1 block text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.computationLabel }}
              </label>
              <div class="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  (click)="computationType.set('MILESTONES')"
                  [class.border-[var(--accent-color)]]="computationType() === 'MILESTONES'"
                  [class.text-[var(--accent-color)]]="computationType() === 'MILESTONES'"
                  class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {{ i18n.t().goals.typeMilestones }}
                </button>
                <button
                  type="button"
                  (click)="computationType.set('HABIT_ACCUMULATION')"
                  [class.border-[var(--accent-color)]]="computationType() === 'HABIT_ACCUMULATION'"
                  [class.text-[var(--accent-color)]]="computationType() === 'HABIT_ACCUMULATION'"
                  class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {{ i18n.t().goals.typeHabit }}
                </button>
                <button
                  type="button"
                  (click)="computationType.set('STATE_TRACKING')"
                  [class.border-[var(--accent-color)]]="computationType() === 'STATE_TRACKING'"
                  [class.text-[var(--accent-color)]]="computationType() === 'STATE_TRACKING'"
                  class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {{ i18n.t().goals.typeState }}
                </button>
              </div>
            </div>

            @if (computationType() === 'MILESTONES') {
              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <label class="text-xs text-[var(--text-muted)]">
                    {{ i18n.t().goals.milestonesLabel }}
                  </label>
                  <button
                    type="button"
                    (click)="addMilestoneRow()"
                    class="cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium text-[var(--accent-color)] hover:bg-[var(--accent-color)]/10"
                  >
                    {{ i18n.t().goals.addMilestone }}
                  </button>
                </div>
                <div class="space-y-1.5">
                  @for (m of milestones(); track $index) {
                    <div class="flex items-center gap-1.5">
                      <input
                        type="text"
                        [value]="m.title"
                        (input)="updateMilestoneTitle($index, $any($event.target).value)"
                        [placeholder]="i18n.t().goals.milestonePlaceholder"
                        class="flex-1 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                      />
                      <button
                        type="button"
                        (click)="removeMilestoneRow($index)"
                        class="cursor-pointer rounded p-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        ✕
                      </button>
                    </div>
                  }
                </div>
              </div>
            }

            @if (computationType() === 'HABIT_ACCUMULATION') {
              <div class="space-y-2.5">
                @if (habits().length === 0) {
                  <p class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-muted)]">
                    {{ i18n.t().goals.noHabitsAvailable }}
                  </p>
                } @else {
                  <div>
                    <label class="mb-1 block text-xs text-[var(--text-muted)]">
                      {{ i18n.t().goals.linkedHabitLabel }}
                    </label>
                    <select
                      [value]="linkedHabitId()"
                      (change)="linkedHabitId.set($any($event.target).value)"
                      class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                    >
                      @for (habit of habits(); track habit.id) {
                        <option [value]="habit.id">
                          {{ habit.name }} ({{ habit.modality === 'BOOLEAN' ? 'Sí/No' : habit.unit || habit.targetThreshold }})
                        </option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="mb-1 block text-xs text-[var(--text-muted)]">
                      {{ i18n.t().goals.targetValueLabel }}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      [value]="targetMetricValue()"
                      (input)="targetMetricValue.set($any($event.target).value)"
                      class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                    />
                  </div>
                }
              </div>
            }

            @if (computationType() === 'STATE_TRACKING') {
              <div class="space-y-2.5">
                @if (states().length === 0) {
                  <p class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-muted)]">
                    {{ i18n.t().goals.noStatesAvailable }}
                  </p>
                } @else {
                  <div>
                    <label class="mb-1 block text-xs text-[var(--text-muted)]">
                      {{ i18n.t().goals.linkedStateLabel }}
                    </label>
                    <select
                      [value]="linkedStateId()"
                      (change)="linkedStateId.set($any($event.target).value)"
                      class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                    >
                      @for (state of states(); track state.id) {
                        <option [value]="state.id">
                          {{ state.name }} ({{ state.minScale }}–{{ state.maxScale }}{{ state.unit ? ' ' + state.unit : '' }})
                        </option>
                      }
                    </select>
                  </div>
                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label class="mb-1 block text-xs text-[var(--text-muted)]">
                        {{ i18n.t().goals.directionLabel }}
                      </label>
                      <select
                        [value]="targetDirection()"
                        (change)="targetDirection.set($any($event.target).value)"
                        class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                      >
                        <option value="AT_LEAST">{{ i18n.t().goals.directionAtLeast }}</option>
                        <option value="AT_MOST">{{ i18n.t().goals.directionAtMost }}</option>
                      </select>
                    </div>
                    <div>
                      <label class="mb-1 block text-xs text-[var(--text-muted)]">
                        {{ i18n.t().goals.targetValueLabel }}
                        @if (selectedState(); as st) {
                          <span class="font-mono text-[10px]">({{ st.minScale }}–{{ st.maxScale }})</span>
                        }
                      </label>
                      <input
                        type="number"
                        [attr.step]="selectedStateStep()"
                        [value]="targetMetricValue()"
                        (input)="targetMetricValue.set($any($event.target).value)"
                        class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                      />
                    </div>
                  </div>
                }
              </div>
            }

            @if (displayError()) {
              <p class="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)]">
                {{ displayError() }}
              </p>
            }

            <div class="flex justify-end gap-2 border-t-[1.5px] border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                (click)="cancel.emit()"
                class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                {{ i18n.t().goals.cancel }}
              </button>
              <button
                type="submit"
                class="cursor-pointer rounded-lg bg-[var(--accent-color)] px-3.5 py-1.5 text-xs font-bold text-[var(--bg-primary)] hover:opacity-90"
              >
                {{ i18n.t().goals.save }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class GoalFormModalComponent implements OnInit {
  readonly i18n = inject(I18nService);

  readonly initialGoal = input<GoalDefinition | null>(null);
  readonly todayDate = input.required<string>();
  readonly habits = input<ReadonlyArray<HabitDefinition>>([]);
  readonly states = input<ReadonlyArray<StateDefinition>>([]);
  readonly externalError = input<string | null>(null);
  readonly inline = input<boolean>(false);

  readonly submitGoal = output<GoalFormSubmitPayload>();
  readonly cancel = output<void>();

  readonly title = signal('');
  readonly description = signal('');
  readonly startDate = signal('');
  readonly deadline = signal('');
  readonly computationType = signal<GoalComputationType>('MILESTONES');
  readonly milestones = signal<EditableMilestone[]>([{ title: '', completed: false }]);
  readonly linkedHabitId = signal('');
  readonly linkedStateId = signal('');
  readonly targetMetricValue = signal('10');
  readonly targetDirection = signal<GoalTargetDirection>('AT_LEAST');
  readonly localError = signal<string | null>(null);

  readonly selectedState = computed(() =>
    this.states().find((s) => s.id === this.linkedStateId()) ?? null,
  );

  readonly selectedStateStep = computed(() => {
    const places = this.selectedState()?.decimalPlaces ?? 0;
    return 1 / 10 ** Math.max(0, Math.min(4, places));
  });

  readonly displayError = computed(() => this.localError() ?? this.externalError());

  ngOnInit(): void {
    const existing = this.initialGoal();
    if (existing) {
      this.title.set(existing.title);
      this.description.set(existing.description ?? '');
      this.startDate.set(existing.startDate);
      this.deadline.set(existing.deadline);
      this.computationType.set(existing.computationType);
      this.milestones.set(
        existing.milestones.length > 0
          ? existing.milestones.map((m) => ({ id: m.id, title: m.title, completed: m.completed }))
          : [{ title: '', completed: false }],
      );
      this.linkedHabitId.set(existing.linkedHabitId ?? this.habits()[0]?.id ?? '');
      this.linkedStateId.set(existing.linkedStateId ?? this.states()[0]?.id ?? '');
      this.targetMetricValue.set(String(existing.targetMetricValue ?? 10));
      this.targetDirection.set(existing.targetDirection ?? 'AT_LEAST');
      return;
    }

    this.startDate.set(this.todayDate());
    this.deadline.set(this.defaultDeadline(this.todayDate()));
    this.linkedHabitId.set(this.habits()[0]?.id ?? '');
    this.linkedStateId.set(this.states()[0]?.id ?? '');
    if (this.states()[0]) {
      this.targetMetricValue.set(String(this.states()[0].maxScale));
    }
  }

  private defaultDeadline(today: string): string {
    const [y, m, d] = today.split('-').map(Number);
    const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
    dt.setUTCDate(dt.getUTCDate() + 30);
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  addMilestoneRow(): void {
    this.milestones.update((list) => [...list, { title: '', completed: false }]);
  }

  updateMilestoneTitle(index: number, value: string): void {
    this.milestones.update((list) =>
      list.map((m, i) => (i === index ? { ...m, title: value } : m)),
    );
  }

  removeMilestoneRow(index: number): void {
    this.milestones.update((list) => list.filter((_, i) => i !== index));
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.localError.set(null);

    const t = this.i18n.t().goals;
    const cleanTitle = this.title().trim();
    if (!cleanTitle) {
      this.localError.set(t.titleLabel);
      return;
    }

    const start = this.startDate().trim() || this.todayDate();
    const due = this.deadline().trim();
    if (!due) {
      this.localError.set(t.requiredDeadlineError);
      return;
    }
    if (due < start) {
      this.localError.set(t.invalidDatesError);
      return;
    }

    const type = this.computationType();
    let parsedMilestones: GoalMilestoneInput[] = [];
    let habitId: string | undefined;
    let stateId: string | undefined;
    let targetValue: number | undefined;

    if (type === 'MILESTONES') {
      parsedMilestones = this.milestones()
        .map((m) => ({
          ...(m.id ? { id: m.id } : {}),
          title: m.title.trim(),
          completed: m.completed,
        }))
        .filter((m) => m.title.length > 0);
    } else if (type === 'HABIT_ACCUMULATION') {
      habitId = this.linkedHabitId().trim();
      targetValue = Number(this.targetMetricValue());
      if (!habitId) {
        this.localError.set(t.selectEntityError);
        return;
      }
      if (!Number.isFinite(targetValue) || targetValue <= 0) {
        this.localError.set(t.invalidTargetError);
        return;
      }
    } else {
      stateId = this.linkedStateId().trim();
      targetValue = Number(this.targetMetricValue());
      const st = this.selectedState();
      if (!stateId || !st) {
        this.localError.set(t.selectEntityError);
        return;
      }
      if (!Number.isFinite(targetValue) || targetValue < st.minScale || targetValue > st.maxScale) {
        this.localError.set(t.invalidTargetError);
        return;
      }
    }

    const existing = this.initialGoal();
    const desc = this.description().trim();

    if (existing) {
      this.submitGoal.emit({
        mode: 'update',
        data: {
          id: existing.id,
          title: cleanTitle,
          description: desc || null,
          computationType: type,
          startDate: start,
          deadline: due,
          milestones: type === 'MILESTONES' ? parsedMilestones : [],
          linkedHabitId: type === 'HABIT_ACCUMULATION' ? habitId : null,
          linkedStateId: type === 'STATE_TRACKING' ? stateId : null,
          targetMetricValue: type === 'MILESTONES' ? null : targetValue,
          targetDirection: this.targetDirection(),
        },
      });
      return;
    }

    this.submitGoal.emit({
      mode: 'create',
      data: {
        title: cleanTitle,
        ...(desc ? { description: desc } : {}),
        status: 'ACTIVE',
        computationType: type,
        startDate: start,
        deadline: due,
        milestones: parsedMilestones,
        ...(type === 'HABIT_ACCUMULATION' && habitId
          ? { linkedHabitId: habitId, targetMetricValue: targetValue }
          : {}),
        ...(type === 'STATE_TRACKING' && stateId
          ? { linkedStateId: stateId, targetMetricValue: targetValue }
          : {}),
        targetDirection: this.targetDirection(),
      },
    });
  }
}
