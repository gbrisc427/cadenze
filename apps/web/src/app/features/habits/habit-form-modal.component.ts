import { Component, OnInit, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type {
  HabitDefinition,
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
}

@Component({
  selector: 'app-habit-form-modal',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      (click)="cancel.emit()"
    >
      <form
        class="w-full max-w-md space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-2xl"
        (click)="$event.stopPropagation()"
        (ngSubmit)="onSubmit()"
      >
        <h3 class="text-sm font-semibold text-[var(--text-primary)]">
          {{ habit() ? i18n.t().habits.editHabit : i18n.t().habits.newHabit }}
        </h3>

        <label class="block space-y-1">
          <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.nameLabel }}</span>
          <input
            type="text"
            [(ngModel)]="name"
            name="habitName"
            required
            [placeholder]="i18n.t().habits.namePlaceholder"
            class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
          />
        </label>

        <div class="grid grid-cols-2 gap-3">
          <label class="block space-y-1">
            <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.modalityLabel }}</span>
            <select
              [(ngModel)]="modality"
              name="habitModality"
              class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            >
              <option value="BOOLEAN">{{ i18n.t().habits.booleanOption }}</option>
              <option value="DISCRETE">{{ i18n.t().habits.discreteOption }}</option>
            </select>
          </label>

          <label class="block space-y-1">
            <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.recurrenceLabel }}</span>
            <select
              [(ngModel)]="recurrence"
              name="habitRecurrence"
              class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            >
              <option value="DAILY">{{ i18n.t().habits.dailyOption }}</option>
              <option value="WEEKLY">{{ i18n.t().habits.weeklyOption }}</option>
              <option value="MONTHLY">{{ i18n.t().habits.monthlyOption }}</option>
            </select>
          </label>
        </div>

        @if (modality === 'DISCRETE') {
          <div class="grid grid-cols-2 gap-3">
            <label class="block space-y-1">
              <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.thresholdLabel }}</span>
              <input
                type="number"
                min="1"
                [(ngModel)]="targetThreshold"
                name="habitThreshold"
                class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>

            <label class="block space-y-1">
              <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().habits.unitLabel }}</span>
              <input
                type="text"
                [(ngModel)]="unit"
                name="habitUnit"
                [placeholder]="i18n.t().habits.unitPlaceholder"
                class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
          </div>
        }

        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().habits.cancel }}
          </button>
          <button
            type="submit"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold hover:opacity-90"
          >
            {{ i18n.t().habits.save }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class HabitFormModalComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly habit = input<HabitDefinition | null>(null);
  readonly save = output<HabitFormPayload>();
  readonly cancel = output<void>();

  name = '';
  modality: HabitModality = 'BOOLEAN';
  recurrence: HabitRecurrence = 'DAILY';
  targetThreshold = 1;
  unit = '';

  ngOnInit(): void {
    const existing = this.habit();
    if (existing) {
      this.name = existing.name;
      this.modality = existing.modality;
      this.recurrence = existing.recurrence;
      this.targetThreshold = existing.targetThreshold;
      this.unit = existing.unit ?? '';
    }
  }

  onSubmit(): void {
    const trimmedName = this.name.trim();
    if (!trimmedName) return;

    this.save.emit({
      id: this.habit()?.id,
      name: trimmedName,
      modality: this.modality,
      recurrence: this.recurrence,
      targetThreshold: this.modality === 'BOOLEAN' ? 1 : Math.max(1, Number(this.targetThreshold) || 1),
      unit: this.modality === 'DISCRETE' && this.unit.trim() ? this.unit.trim() : undefined,
    });
  }
}
