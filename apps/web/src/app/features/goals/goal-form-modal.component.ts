import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import type {
  GoalComputationType,
  GoalCreateRequest,
  GoalDefinition,
  GoalMilestoneInput,
  GoalRecurrence,
  GoalTargetDirection,
  GoalUpdateRequest,
  HabitDefinition,
  StateDefinition,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { DatePickerComponent } from '../../shared/ui/date-picker.component';
import { FloatingInputComponent } from '../../shared/ui/floating-input.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';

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
  imports: [DatePickerComponent, FloatingInputComponent, SegmentedTabsComponent],
  template: `
    @if (inline()) {
      <form novalidate (submit)="onSubmit($event)" class="space-y-3.5 pt-1">
        <app-floating-input
          [label]="i18n.t().goals.titleLabel"
          [value]="title()"
          [placeholder]="i18n.t().goals.titlePlaceholder"
          (valueChange)="title.set($event)"
        />

        <app-floating-input
          [label]="i18n.t().goals.descriptionLabel"
          [value]="description()"
          [multiline]="true"
          [rows]="3"
          [maxLength]="maxDescriptionLength"
          [showCounter]="true"
          [placeholder]="i18n.t().goals.descriptionPlaceholder"
          (valueChange)="onDescriptionInput($event)"
        />

        <div>
          <label class="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
            {{ i18n.t().goals.recurrenceLabel }}
          </label>
          <app-segmented-tabs
            [tabs]="recurrenceTabs()"
            [activeId]="recurrence()"
            size="sm"
            (selectTab)="onRecurrenceChange($event)"
          />
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              {{ i18n.t().goals.startDateLabel }}
            </label>
            <app-date-picker
              class="w-full"
              [value]="startDate()"
              [fullWidth]="true"
              align="left"
              testId="goal-start-date-picker"
              (valueChange)="startDate.set($event)"
            />
          </div>

          @if (recurrence() === 'NONE') {
            <div>
              <label class="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                {{ i18n.t().goals.deadlineLabel }} *
              </label>
              <app-date-picker
                class="w-full"
                [value]="deadline()"
                [min]="startDate() || null"
                [fullWidth]="true"
                align="right"
                testId="goal-deadline-picker"
                (valueChange)="deadline.set($event)"
              />
            </div>
          } @else {
            <div class="flex flex-col justify-end">
              <div class="glass-well flex h-[38px] items-center rounded-xl px-2.5 text-[10px] leading-tight text-[var(--text-muted)]">
                {{ recurrenceHint() }}
              </div>
            </div>
          }
        </div>

        <div>
          <label class="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
            {{ i18n.t().goals.computationLabel }}
          </label>
          <app-segmented-tabs
            [tabs]="computationTabs()"
            [activeId]="computationType()"
            size="sm"
            (selectTab)="onComputationTypeChange($event)"
          />
        </div>

        @if (computationType() === 'MILESTONES') {
          <div class="space-y-2.5">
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
                <app-floating-input
                  class="flex-1"
                  [label]="i18n.t().goals.milestonePlaceholder"
                  [value]="m.title"
                  (valueChange)="updateMilestoneTitle($index, $event)"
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
          <div class="space-y-3">
            @if (habits().length === 0) {
              <p class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.noHabitsAvailable }}
              </p>
            } @else {
              <select
                [value]="linkedHabitId()"
                (change)="linkedHabitId.set($any($event.target).value)"
                class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
              >
                @for (habit of habits(); track habit.id) {
                  <option [value]="habit.id">{{ habit.name }}</option>
                }
              </select>
              <app-floating-input
                [label]="i18n.t().goals.targetValueLabel"
                type="number"
                [min]="1"
                [step]="1"
                [monoValue]="true"
                [value]="targetMetricValue()"
                (valueChange)="targetMetricValue.set($event)"
              />
            }
          </div>
        }

        @if (computationType() === 'STATE_TRACKING') {
          <div class="space-y-3">
            @if (states().length === 0) {
              <p class="rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.noStatesAvailable }}
              </p>
            } @else {
              <select
                [value]="linkedStateId()"
                (change)="linkedStateId.set($any($event.target).value)"
                class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
              >
                @for (state of states(); track state.id) {
                  <option [value]="state.id">{{ state.name }} ({{ state.minScale }}–{{ state.maxScale }})</option>
                }
              </select>
              <div class="grid grid-cols-2 gap-2">
                <select
                  [value]="targetDirection()"
                  (change)="targetDirection.set($any($event.target).value)"
                  class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                >
                  <option value="AT_LEAST">{{ i18n.t().goals.directionAtLeast }}</option>
                  <option value="AT_MOST">{{ i18n.t().goals.directionAtMost }}</option>
                </select>
                <app-floating-input
                  [label]="i18n.t().goals.targetValueLabel"
                  type="number"
                  [step]="selectedStateStep()"
                  [monoValue]="true"
                  [value]="targetMetricValue()"
                  (valueChange)="targetMetricValue.set($event)"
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
        class="glass-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        (click)="cancel.emit()"
      >
        <div
          class="glass-modal animate-popover flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl"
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

          <form novalidate (submit)="onSubmit($event)" class="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <app-floating-input
              [label]="i18n.t().goals.titleLabel"
              [value]="title()"
              [placeholder]="i18n.t().goals.titlePlaceholder"
              (valueChange)="title.set($event)"
            />

            <app-floating-input
              [label]="i18n.t().goals.descriptionLabel"
              [value]="description()"
              [multiline]="true"
              [rows]="3"
              [maxLength]="maxDescriptionLength"
              [showCounter]="true"
              [placeholder]="i18n.t().goals.descriptionPlaceholder"
              (valueChange)="onDescriptionInput($event)"
            />

            <div>
              <label class="mb-1 block text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.recurrenceLabel }}
              </label>
              <app-segmented-tabs
                [tabs]="recurrenceTabs()"
                [activeId]="recurrence()"
                size="sm"
                (selectTab)="onRecurrenceChange($event)"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs text-[var(--text-muted)]">
                  {{ i18n.t().goals.startDateLabel }}
                </label>
                <app-date-picker
                  class="w-full"
                  [value]="startDate()"
                  [fullWidth]="true"
                  align="left"
                  testId="goal-start-date-picker"
                  (valueChange)="startDate.set($event)"
                />
              </div>

              @if (recurrence() === 'NONE') {
                <div>
                  <label class="mb-1 block text-xs text-[var(--text-muted)]">
                    {{ i18n.t().goals.deadlineLabel }} *
                  </label>
                  <app-date-picker
                    class="w-full"
                    [value]="deadline()"
                    [min]="startDate() || null"
                    [fullWidth]="true"
                    align="right"
                    testId="goal-deadline-picker"
                    (valueChange)="deadline.set($event)"
                  />
                </div>
              } @else {
                <div class="flex flex-col justify-end">
                  <div class="glass-well flex h-[38px] items-center rounded-xl px-3 text-[11px] leading-tight text-[var(--text-muted)]">
                    {{ recurrenceHint() }}
                  </div>
                </div>
              }
            </div>

            <div>
              <label class="mb-1 block text-xs text-[var(--text-muted)]">
                {{ i18n.t().goals.computationLabel }}
              </label>
              <app-segmented-tabs
                [tabs]="computationTabs()"
                [activeId]="computationType()"
                size="sm"
                (selectTab)="onComputationTypeChange($event)"
              />
            </div>

            @if (computationType() === 'MILESTONES') {
              <div class="space-y-2.5">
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
                <div class="space-y-2.5">
                  @for (m of milestones(); track $index) {
                    <div class="flex items-center gap-1.5">
                      <app-floating-input
                        class="flex-1"
                        [label]="i18n.t().goals.milestonePlaceholder"
                        [value]="m.title"
                        (valueChange)="updateMilestoneTitle($index, $event)"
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
              <div class="space-y-3">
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
                      class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                    >
                      @for (habit of habits(); track habit.id) {
                        <option [value]="habit.id">
                          {{ habit.name }} ({{ habit.modality === 'BOOLEAN' ? 'Sí/No' : habit.unit || habit.targetThreshold }})
                        </option>
                      }
                    </select>
                  </div>
                  <app-floating-input
                    [label]="i18n.t().goals.targetValueLabel"
                    type="number"
                    [min]="1"
                    [step]="1"
                    [monoValue]="true"
                    [value]="targetMetricValue()"
                    (valueChange)="targetMetricValue.set($event)"
                  />
                }
              </div>
            }

            @if (computationType() === 'STATE_TRACKING') {
              <div class="space-y-3">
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
                      class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                    >
                      @for (state of states(); track state.id) {
                        <option [value]="state.id">
                          {{ state.name }} ({{ state.minScale }}–{{ state.maxScale }}{{ state.unit ? ' ' + state.unit : '' }})
                        </option>
                      }
                    </select>
                  </div>
                  <div class="grid grid-cols-2 items-end gap-3">
                    <div>
                      <label class="mb-1 block text-xs text-[var(--text-muted)]">
                        {{ i18n.t().goals.directionLabel }}
                      </label>
                      <select
                        [value]="targetDirection()"
                        (change)="targetDirection.set($any($event.target).value)"
                        class="w-full rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none"
                      >
                        <option value="AT_LEAST">{{ i18n.t().goals.directionAtLeast }}</option>
                        <option value="AT_MOST">{{ i18n.t().goals.directionAtMost }}</option>
                      </select>
                    </div>
                    <app-floating-input
                      [label]="i18n.t().goals.targetValueLabel + (selectedState() ? ' (' + selectedState()!.minScale + '–' + selectedState()!.maxScale + ')' : '')"
                      type="number"
                      [step]="selectedStateStep()"
                      [monoValue]="true"
                      [value]="targetMetricValue()"
                      (valueChange)="targetMetricValue.set($event)"
                    />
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

  readonly maxDescriptionLength = 150;
  readonly title = signal('');
  readonly description = signal('');
  readonly startDate = signal('');
  readonly deadline = signal('');
  readonly recurrence = signal<GoalRecurrence>('NONE');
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

  readonly recurrenceTabs = computed((): SegmentedTabItem[] => {
    const t = this.i18n.t().goals;
    return [
      { id: 'NONE', label: t.recurrenceNone },
      { id: 'WEEKLY', label: t.recurrenceWeekly },
      { id: 'MONTHLY', label: t.recurrenceMonthly },
    ];
  });

  readonly recurrenceHint = computed(() => {
    const t = this.i18n.t().goals;
    return this.recurrence() === 'MONTHLY' ? t.autoResetMonthlyHint : t.autoResetWeeklyHint;
  });

  readonly computationTabs = computed((): SegmentedTabItem[] => {
    const t = this.i18n.t().goals;
    return [
      { id: 'MILESTONES', label: t.typeMilestones },
      { id: 'HABIT_ACCUMULATION', label: t.typeHabit },
      { id: 'STATE_TRACKING', label: t.typeState },
    ];
  });

  onRecurrenceChange(id: string): void {
    if (id === 'NONE' || id === 'WEEKLY' || id === 'MONTHLY') {
      this.recurrence.set(id);
    }
  }

  onComputationTypeChange(id: string): void {
    if (id === 'MILESTONES' || id === 'HABIT_ACCUMULATION' || id === 'STATE_TRACKING') {
      this.computationType.set(id);
    }
  }

  ngOnInit(): void {
    const existing = this.initialGoal();
    if (existing) {
      this.title.set(existing.title);
      this.description.set(existing.description ?? '');
      this.recurrence.set(existing.recurrence ?? 'NONE');
      this.startDate.set(existing.startDate);
      this.deadline.set(existing.deadline ?? this.defaultDeadline(this.todayDate()));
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

  onDescriptionInput(value: string): void {
    this.description.set(value.slice(0, this.maxDescriptionLength));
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

    const rec = this.recurrence();
    const start = this.startDate().trim() || this.todayDate();
    const due = this.deadline().trim();
    if (rec === 'NONE') {
      if (!due) {
        this.localError.set(t.requiredDeadlineError);
        return;
      }
      if (due < start) {
        this.localError.set(t.invalidDatesError);
        return;
      }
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
    const desc = this.description().trim().slice(0, this.maxDescriptionLength);

    if (existing) {
      this.submitGoal.emit({
        mode: 'update',
        data: {
          id: existing.id,
          title: cleanTitle,
          description: desc || null,
          recurrence: rec,
          computationType: type,
          startDate: start,
          deadline: rec === 'NONE' ? due : null,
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
        recurrence: rec,
        computationType: type,
        startDate: start,
        ...(rec === 'NONE' ? { deadline: due } : {}),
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
