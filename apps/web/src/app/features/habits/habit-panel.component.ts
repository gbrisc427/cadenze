import { Component, OnInit, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { HabitDayItem, HabitDefinition } from '@cadenze/shared';
import { HABIT_GATEWAY } from '../../core/gateways/habit.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { HabitDeleteModalComponent } from './habit-delete-modal.component';
import {
  HabitFormModalComponent,
  type HabitFormPayload,
} from './habit-form-modal.component';
import { HabitRowComponent } from './habit-row.component';
import { DatePickerComponent } from '../../shared/ui/date-picker.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';

@Component({
  selector: 'app-habit-panel',
  standalone: true,
  imports: [
    DatePickerComponent,
    FormsModule,
    LiquidCreateComponent,
    HabitRowComponent,
    HabitFormModalComponent,
    HabitDeleteModalComponent,
  ],
  host: { class: 'relative flex min-h-0 flex-1 flex-col' },
  template: `
    @if (!collapsed()) {
      <aside
        [class.w-72]="!embedded()"
        [class.border-l]="!embedded()"
        [class.bg-transparent]="true"
        class="flex h-full min-h-0 w-full flex-1 flex-col border-[var(--border-subtle)]"
      >
        @if (!embedded()) {
          <div class="flex h-10 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-3">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {{ i18n.t().habits.title }}
            </span>
            <div class="flex items-center gap-1">
              <button
                type="button"
                (click)="toggleCollapse.emit()"
                [title]="i18n.t().habits.togglePanel"
                class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-3.5 w-3.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        }

        @if (!embedded()) {
          <!-- Selector de fecha retroactivo solo en pagina dedicada /habits -->
          <div class="flex shrink-0 items-center gap-2 border-b-[1.5px] border-[var(--border-subtle)] px-3 py-2">
            <app-date-picker
              class="min-w-0 flex-1"
              [value]="selectedDate()"
              [max]="todayDate()"
              [fullWidth]="true"
              align="right"
              (valueChange)="onDateChange($event)"
            />
          </div>
        }
        @if (errorMessage()) {
          <p class="shrink-0 px-3 pt-2 text-[10px] text-[var(--text-primary)]">{{ errorMessage() }}</p>
        }

        <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 pb-24">
          @if (items().length === 0) {
            <p class="py-4 text-center text-[11px] text-[var(--text-muted)]">
              {{ i18n.t().habits.empty }}
            </p>
          } @else {
            @for (item of items(); track item.habit.id) {
              <app-habit-row
                [item]="item"
                (toggleBoolean)="onLogBoolean(item.habit.id, $event)"
                (changeValue)="onLogDiscrete(item.habit.id, $event)"
                (edit)="openEditModal(item.habit)"
                (remove)="pendingDeleteHabit.set(item.habit)"
              />
            }
          }

          @if (archivedHabits().length > 0) {
            <div class="pt-3">
              <button
                type="button"
                (click)="showArchived.set(!showArchived())"
                class="flex w-full cursor-pointer items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <span>{{ i18n.t().habits.archivedLabel }} ({{ archivedHabits().length }})</span>
                <span>{{ showArchived() ? '▾' : '▸' }}</span>
              </button>

              @if (showArchived()) {
                <ul class="mt-2 space-y-1.5">
                  @for (archived of archivedHabits(); track archived.id) {
                    <li class="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)]/40 px-2.5 py-1.5 text-[11px]">
                      <span class="truncate text-[var(--text-muted)]">{{ archived.name }}</span>
                      <button
                        type="button"
                        (click)="onRestoreHabit(archived.id)"
                        class="cursor-pointer font-mono text-[10px] text-[var(--accent-color)] hover:underline"
                      >
                        {{ i18n.t().habits.restoreAction }}
                      </button>
                    </li>
                  }
                </ul>
              }
            </div>
          }
        </div>
      </aside>

      <!-- Creacion liquida inline estilo bencho.dev/blocks/liq-create -->
      <app-liquid-create
        [open]="createOpen()"
        [title]="i18n.t().habits.newHabit"
        triggerTestId="habit-add-btn"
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
    }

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
export class HabitPanelComponent implements OnInit {
  private readonly habitGateway = inject(HABIT_GATEWAY);
  readonly i18n = inject(I18nService);
  private readonly sound = inject(SoundEffectsService);

  readonly date = input.required<string>();
  readonly todayDate = input.required<string>();
  readonly collapsed = input<boolean>(false);
  readonly embedded = input<boolean>(false);

  readonly toggleCollapse = output<void>();
  readonly catalogChanged = output<void>();
  readonly pulseChanged = output<void>();

  readonly selectedDate = signal<string>('');
  readonly items = signal<HabitDayItem[]>([]);
  readonly archivedHabits = signal<HabitDefinition[]>([]);
  readonly showArchived = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly createOpen = signal(false);
  readonly formModalOpen = signal(false);
  readonly formSaving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly editingHabit = signal<HabitDefinition | null>(null);
  readonly pendingDeleteHabit = signal<HabitDefinition | null>(null);

  constructor() {
    effect(() => {
      const incoming = this.date();
      if (incoming && incoming !== this.selectedDate()) {
        this.selectedDate.set(incoming);
        void this.loadForDate(incoming);
      }
    });
  }

  async ngOnInit(): Promise<void> {
    if (!this.selectedDate()) {
      this.selectedDate.set(this.date());
    }
    await this.reloadAll();
  }

  async onDateChange(nextDate: string): Promise<void> {
    if (!nextDate) return;
    if (nextDate > this.todayDate()) {
      this.errorMessage.set(this.i18n.t().habits.futureError);
      return;
    }

    this.errorMessage.set(null);
    this.selectedDate.set(nextDate);
    await this.loadForDate(nextDate);
  }

  onCreateToggle(open: boolean): void {
    this.formError.set(null);
    this.editingHabit.set(null);
    this.createOpen.set(open);
  }

  openCreateModal(): void {
    this.editingHabit.set(null);
    this.formError.set(null);
    this.createOpen.set(true);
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
        this.sound.play('entity.create');
      }

      this.closeFormModal();
      await this.reloadAll();
      this.catalogChanged.emit();
    } catch (err) {
      this.sound.play('action.error');
      const message = err instanceof Error ? err.message : 'Error al guardar el hábito.';
      this.formError.set(message);
    } finally {
      this.formSaving.set(false);
    }
  }

  async onLogBoolean(habitId: string, completed: boolean): Promise<void> {
    this.errorMessage.set(null);
    const result = await this.habitGateway.logDay({
      habitId,
      date: this.selectedDate(),
      completed,
    });
    this.sound.play(completed ? 'habit.complete' : 'habit.uncheck');
    this.items.set(result.items);
    this.pulseChanged.emit();
  }

  async onLogDiscrete(habitId: string, value: number): Promise<void> {
    this.errorMessage.set(null);
    const prevCompleted = this.items().find((i) => i.habit.id === habitId)?.entry?.completed ?? false;
    const result = await this.habitGateway.logDay({
      habitId,
      date: this.selectedDate(),
      value,
    });
    const nextCompleted = result.items.find((i) => i.habit.id === habitId)?.entry?.completed ?? false;
    if (nextCompleted && !prevCompleted) {
      this.sound.play('habit.complete');
    }
    this.items.set(result.items);
    this.pulseChanged.emit();
  }

  async onArchiveHabit(habitId: string): Promise<void> {
    await this.habitGateway.archive({ id: habitId });
    this.sound.play('entity.delete');
    this.pendingDeleteHabit.set(null);
    await this.reloadAll();
    this.catalogChanged.emit();
  }

  async onDeleteHabitForever(habitId: string): Promise<void> {
    await this.habitGateway.delete({ id: habitId });
    this.sound.play('entity.delete');
    this.pendingDeleteHabit.set(null);
    await this.reloadAll();
    this.catalogChanged.emit();
  }

  async onRestoreHabit(habitId: string): Promise<void> {
    await this.habitGateway.update({ id: habitId, archived: false });
    await this.reloadAll();
    this.catalogChanged.emit();
  }

  private async reloadAll(): Promise<void> {
    await Promise.all([
      this.loadForDate(this.selectedDate()),
      this.loadArchived(),
    ]);
  }

  private async loadForDate(targetDate: string): Promise<void> {
    if (!targetDate) return;
    const result = await this.habitGateway.getDayLogs({ date: targetDate });
    this.items.set(result.items);
  }

  private async loadArchived(): Promise<void> {
    const all = await this.habitGateway.list({ includeArchived: true });
    this.archivedHabits.set(all.filter((habit) => habit.archived));
  }
}
