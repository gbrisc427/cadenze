import { Component, computed, inject, input, output } from '@angular/core';
import type { HabitDayItem } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-habit-row',
  standalone: true,
  template: `
    <div
      class="group rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-2.5 transition-colors hover:border-[var(--accent-color)]/35"
    >
      <div class="flex items-start justify-between gap-2">
        @if (item().habit.modality === 'BOOLEAN') {
          <button
            type="button"
            data-testid="habit-bool-toggle"
            (click)="toggleBoolean.emit(!isCompleted())"
            class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
          >
            <span
              class="flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] transition-colors"
              [style.border-color]="isCompleted() ? 'var(--accent-color)' : 'rgba(238,227,225,0.28)'"
              [style.background-color]="isCompleted() ? 'var(--accent-color)' : 'transparent'"
              [style.color]="'var(--bg-primary)'"
            >
              @if (isCompleted()) {
                ✓
              }
            </span>
            <span
              class="truncate text-xs font-medium"
              [class.text-[var(--text-primary)]]="!isCompleted()"
              [class.text-[var(--accent-color)]]="isCompleted()"
            >
              {{ item().habit.name }}
            </span>
          </button>
        } @else {
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs font-medium text-[var(--text-primary)]">
              {{ item().habit.name }}
            </p>
            <div class="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                data-testid="habit-dec-btn"
                (click)="stepDiscrete(-1)"
                class="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
              >
                −
              </button>
              <span class="min-w-[54px] text-center font-mono text-[11px] text-[var(--text-primary)]">
                {{ currentValue() }} / {{ item().habit.targetThreshold }}
                @if (item().habit.unit) {
                  <span class="text-[var(--text-muted)]"> {{ item().habit.unit }}</span>
                }
              </span>
              <button
                type="button"
                data-testid="habit-inc-btn"
                (click)="stepDiscrete(1)"
                class="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
              >
                +
              </button>
            </div>
            <div class="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                class="h-full rounded-full transition-all"
                style="background-color: var(--accent-color)"
                [style.width.%]="progressPercent()"
              ></div>
            </div>
          </div>
        }

        <div class="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            (click)="edit.emit()"
            title="Edit"
            class="cursor-pointer rounded px-1 py-0.5 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            ✎
          </button>
          <button
            type="button"
            data-testid="habit-remove-btn"
            (click)="remove.emit()"
            title="Archive / Delete"
            class="cursor-pointer rounded px-1 py-0.5 text-xs text-[var(--text-muted)] hover:bg-red-500/15 hover:text-red-300"
          >
            ×
          </button>
        </div>
      </div>

      <div class="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
        <span>{{ item().monthlyStats.adherenceRate }}%</span>
        <span>{{ i18n.t().habits.streakLabel }} {{ item().monthlyStats.currentStreak }}d</span>
      </div>
    </div>
  `,
})
export class HabitRowComponent {
  readonly i18n = inject(I18nService);
  readonly item = input.required<HabitDayItem>();

  readonly toggleBoolean = output<boolean>();
  readonly changeValue = output<number>();
  readonly edit = output<void>();
  readonly remove = output<void>();

  readonly isCompleted = computed(() => this.item().entry?.completed ?? false);
  readonly currentValue = computed(() => this.item().entry?.value ?? 0);
  readonly progressPercent = computed(() => {
    const threshold = this.item().habit.targetThreshold || 1;
    return Math.min(100, Math.round((this.currentValue() / threshold) * 100));
  });

  stepDiscrete(delta: number): void {
    const next = Math.max(0, this.currentValue() + delta);
    this.changeValue.emit(next);
  }
}
