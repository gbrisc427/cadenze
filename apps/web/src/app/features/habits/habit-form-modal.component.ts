import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import type {
  HabitDefinition,
  HabitHeatmapRange,
  HabitModality,
  HabitRecurrence,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';

export interface HabitFormPayload {
  id?: string;
  name: string;
  modality: HabitModality;
  recurrence: HabitRecurrence;
  targetThreshold: number;
  unit?: string;
  heatmapRange?: HabitHeatmapRange;
}

@Component({
  selector: 'app-habit-form-modal',
  standalone: true,
  template: `
    @if (inline()) {
      <form
        novalidate
        class="space-y-3"
        (submit)="$event.preventDefault(); onSubmit()"
      >
        <label class="block space-y-1">
          <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().habits.nameLabel }}</span>
          <input
            type="text"
            [value]="name()"
            (input)="name.set(readValue($event))"
            [placeholder]="i18n.t().habits.namePlaceholder"
            class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
          />
        </label>

        <div class="grid grid-cols-2 gap-2.5">
          <label class="block space-y-1">
            <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().habits.modalityLabel }}</span>
            <select
              [value]="modality()"
              (change)="setModality(readValue($event))"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            >
              <option value="BOOLEAN">{{ i18n.t().habits.booleanOption }}</option>
              <option value="DISCRETE">{{ i18n.t().habits.discreteOption }}</option>
            </select>
          </label>

          <label class="block space-y-1">
            <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().habits.recurrenceLabel }}</span>
            <select
              [value]="recurrence()"
              (change)="setRecurrence(readValue($event))"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            >
              <option value="DAILY">{{ i18n.t().habits.dailyOption }}</option>
              <option value="WEEKLY">{{ i18n.t().habits.weeklyOption }}</option>
              <option value="MONTHLY">{{ i18n.t().habits.monthlyOption }}</option>
            </select>
          </label>
        </div>

        @if (modality() === 'DISCRETE') {
          <div class="grid grid-cols-2 gap-2.5">
            <label class="block space-y-1">
              <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().habits.thresholdLabel }}</span>
              <input
                type="number"
                min="1"
                [value]="targetThreshold()"
                (input)="targetThreshold.set(readValue($event))"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>

            <label class="block space-y-1">
              <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().habits.unitLabel }}</span>
              <input
                type="text"
                [value]="unit()"
                (input)="unit.set(readValue($event))"
                [placeholder]="i18n.t().habits.unitPlaceholder"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
          </div>
        }

        @if (error() || externalError()) {
          <p class="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]">
            {{ error() || externalError() }}
          </p>
        }

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().habits.cancel }}
          </button>
          <button
            type="submit"
            [disabled]="saving()"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold hover:opacity-90 disabled:opacity-50"
          >
            {{ i18n.t().habits.save }}
          </button>
        </div>
      </form>
    } @else {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
        (click)="cancel.emit()"
      >
        <form
          novalidate
          class="w-full max-w-md space-y-4 rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-2xl"
          (click)="$event.stopPropagation()"
          (submit)="$event.preventDefault(); onSubmit()"
        >
          <h3 class="text-sm font-bold text-[var(--text-primary)]">
            {{ habit() ? i18n.t().habits.editHabit : i18n.t().habits.newHabit }}
          </h3>

          <label class="block space-y-1">
            <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.nameLabel }}</span>
            <input
              type="text"
              [value]="name()"
              (input)="name.set(readValue($event))"
              [placeholder]="i18n.t().habits.namePlaceholder"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>

          <div class="grid grid-cols-2 gap-3">
            <label class="block space-y-1">
              <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.modalityLabel }}</span>
              <select
                [value]="modality()"
                (change)="setModality(readValue($event))"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="BOOLEAN">{{ i18n.t().habits.booleanOption }}</option>
                <option value="DISCRETE">{{ i18n.t().habits.discreteOption }}</option>
              </select>
            </label>

            <label class="block space-y-1">
              <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.recurrenceLabel }}</span>
              <select
                [value]="recurrence()"
                (change)="setRecurrence(readValue($event))"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="DAILY">{{ i18n.t().habits.dailyOption }}</option>
                <option value="WEEKLY">{{ i18n.t().habits.weeklyOption }}</option>
                <option value="MONTHLY">{{ i18n.t().habits.monthlyOption }}</option>
              </select>
            </label>
          </div>

          @if (modality() === 'DISCRETE') {
            <div class="grid grid-cols-2 gap-3">
              <label class="block space-y-1">
                <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.thresholdLabel }}</span>
                <input
                  type="number"
                  min="1"
                  [value]="targetThreshold()"
                  (input)="targetThreshold.set(readValue($event))"
                  class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                />
              </label>

              <label class="block space-y-1">
                <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.unitLabel }}</span>
                <input
                  type="text"
                  [value]="unit()"
                  (input)="unit.set(readValue($event))"
                  [placeholder]="i18n.t().habits.unitPlaceholder"
                  class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                />
              </label>
            </div>
          }

          @if (habit()) {
            <label class="block space-y-1">
              <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.heatmapRangeLabel }}</span>
              <select
                data-testid="habit-heatmap-range-select"
                [value]="heatmapRange()"
                (change)="setHeatmapRange(readValue($event))"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="WEEK">{{ i18n.t().habits.rangeWeek }}</option>
                <option value="MONTH">{{ i18n.t().habits.rangeMonth }}</option>
                <option value="YEAR">{{ i18n.t().habits.rangeYear }}</option>
              </select>
            </label>
          }

          @if (error() || externalError()) {
            <p class="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-1.5 text-[11px] text-[var(--text-primary)]">
              {{ error() || externalError() }}
            </p>
          }

          <div class="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="cancel.emit()"
              class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {{ i18n.t().habits.cancel }}
            </button>
            <button
              type="submit"
              [disabled]="saving()"
              style="background-color: var(--accent-color); color: var(--bg-primary)"
              class="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold hover:opacity-90 disabled:opacity-50"
            >
              {{ i18n.t().habits.save }}
            </button>
          </div>
        </form>
      </div>
    }
  `,
})
export class HabitFormModalComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly habit = input<HabitDefinition | null>(null);
  readonly saving = input<boolean>(false);
  readonly externalError = input<string | null>(null);
  readonly inline = input<boolean>(false);
  readonly save = output<HabitFormPayload>();
  readonly cancel = output<void>();

  readonly error = signal<string | null>(null);
  readonly name = signal('');
  readonly modality = signal<HabitModality>('BOOLEAN');
  readonly recurrence = signal<HabitRecurrence>('DAILY');
  readonly targetThreshold = signal('1');
  readonly unit = signal('');
  readonly heatmapRange = signal<HabitHeatmapRange>('WEEK');

  ngOnInit(): void {
    const existing = this.habit();
    if (existing) {
      this.name.set(existing.name);
      this.modality.set(existing.modality);
      this.recurrence.set(existing.recurrence);
      this.targetThreshold.set(String(existing.targetThreshold));
      this.unit.set(existing.unit ?? '');
      this.heatmapRange.set(existing.heatmapRange ?? 'WEEK');
    }
  }

  readValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  setModality(value: string): void {
    this.modality.set(value === 'DISCRETE' ? 'DISCRETE' : 'BOOLEAN');
  }

  setRecurrence(value: string): void {
    if (value === 'WEEKLY' || value === 'MONTHLY') {
      this.recurrence.set(value);
      return;
    }
    this.recurrence.set('DAILY');
  }

  setHeatmapRange(value: string): void {
    if (value === 'MONTH' || value === 'YEAR') {
      this.heatmapRange.set(value);
      return;
    }
    this.heatmapRange.set('WEEK');
  }

  onSubmit(): void {
    const trimmedName = this.name().trim();
    if (!trimmedName) {
      this.error.set(
        this.i18n.language() === 'en'
          ? 'Please enter a name for the habit.'
          : 'Introduce un nombre para el hábito.',
      );
      return;
    }

    this.error.set(null);
    this.save.emit({
      id: this.habit()?.id,
      name: trimmedName,
      modality: this.modality(),
      recurrence: this.recurrence(),
      targetThreshold:
        this.modality() === 'BOOLEAN' ? 1 : Math.max(1, Number(this.targetThreshold()) || 1),
      unit: this.modality() === 'DISCRETE' && this.unit().trim() ? this.unit().trim() : undefined,
      heatmapRange: this.habit() ? this.heatmapRange() : undefined,
    });
  }
}
