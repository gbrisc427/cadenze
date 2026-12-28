import { Component, computed, inject, input, output } from '@angular/core';
import type { HabitDayItem } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { RollingCounterComponent } from '../../shared/ui/rolling-counter.component';

@Component({
  selector: 'app-habit-row',
  standalone: true,
  imports: [LineIconComponent, RollingCounterComponent],
  host: { class: 'block' },
  template: `
    <div
      class="glass-card group rounded-2xl p-3.5"
      [style.border-color]="isCompleted() ? 'var(--accent-color)' : null"
    >
      @if (item().habit.modality === 'BOOLEAN') {
        <div class="flex items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="habit-bool-toggle"
            (click)="toggleBoolean.emit(!isCompleted())"
            class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
          >
            <!-- Bencho liq-toggle -->
            <span
              class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition-colors duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              [style.background-color]="isCompleted() ? 'var(--accent-color)' : 'var(--bg-elevated)'"
              [style.border]="isCompleted() ? '1.5px solid var(--accent-color)' : '1.5px solid var(--border-strong)'"
            >
              <span
                class="h-4 w-4 rounded-full transition-all duration-[240ms] ease-[cubic-bezier(0.34,1.38,0.64,1)]"
                [style.background-color]="isCompleted() ? 'var(--bg-primary)' : 'rgba(238,227,225,0.55)'"
                [style.transform]="isCompleted() ? 'translateX(19px)' : 'translateX(0)'"
              ></span>
            </span>
            <span class="flex min-w-0 items-center gap-1.5">
              <span class="truncate text-xs font-semibold text-[var(--text-primary)]">
                {{ item().habit.name }}
              </span>
              @if (isPeriodHabit()) {
                <span class="shrink-0 rounded bg-[var(--bg-elevated)] px-1 py-0.5 font-mono text-[9px] font-bold uppercase text-[var(--text-muted)]">
                  {{ periodShortLabel() }}
                </span>
              }
            </span>
          </button>

          <div class="flex shrink-0 items-center gap-1.5">
            <div class="pointer-events-none flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
              <button
                type="button"
                (click)="edit.emit()"
                [title]="i18n.t().habits.editHabit"
                class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <app-line-icon name="edit" [size]="13" />
              </button>
              <button
                type="button"
                data-testid="habit-remove-btn"
                (click)="remove.emit()"
                [title]="i18n.t().habits.archiveAction"
                class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <app-line-icon name="trash" [size]="13" />
              </button>
            </div>
            <span
              data-testid="habit-streak-badge"
              class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold transition-colors duration-[180ms]"
              [style.background-color]="isCompleted() ? 'var(--surface-aux)' : 'transparent'"
              [style.color]="isCompleted() ? 'var(--text-primary)' : 'var(--text-muted)'"
            >
              @if (currentStreak() > 0) {
                <app-line-icon
                  data-testid="habit-streak-flame"
                  name="flame"
                  [size]="11"
                  [animated]="isCompleted()"
                  [style.color]="isCompleted() ? 'var(--accent-color)' : 'var(--text-muted)'"
                />
              }
              <span>{{ currentStreak() }}{{ streakSuffix() }}</span>
            </span>
          </div>
        </div>
      } @else {
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-1.5">
              <p class="min-w-0 truncate text-xs font-semibold text-[var(--text-primary)]">
                {{ item().habit.name }}
              </p>
              @if (isPeriodHabit()) {
                <span class="shrink-0 rounded bg-[var(--bg-elevated)] px-1 py-0.5 font-mono text-[9px] font-bold uppercase text-[var(--text-muted)]">
                  {{ periodShortLabel() }}
                </span>
              }
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
              <div class="pointer-events-none flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
                <button
                  type="button"
                  (click)="edit.emit()"
                  [title]="i18n.t().habits.editHabit"
                  class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <app-line-icon name="edit" [size]="13" />
                </button>
                <button
                  type="button"
                  data-testid="habit-remove-btn"
                  (click)="remove.emit()"
                  [title]="i18n.t().habits.archiveAction"
                  class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <app-line-icon name="trash" [size]="13" />
                </button>
              </div>
              <span
                data-testid="habit-streak-badge"
                class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold transition-colors duration-[180ms]"
                [style.background-color]="isCompleted() ? 'var(--surface-aux)' : 'transparent'"
                [style.color]="isCompleted() ? 'var(--text-primary)' : 'var(--text-muted)'"
              >
                @if (currentStreak() > 0) {
                  <app-line-icon
                    data-testid="habit-streak-flame"
                    name="flame"
                    [size]="11"
                    [animated]="isCompleted()"
                    [style.color]="isCompleted() ? 'var(--accent-color)' : 'var(--text-muted)'"
                  />
                }
                <span>{{ currentStreak() }}{{ streakSuffix() }}</span>
              </span>
            </div>
          </div>

          <app-rolling-counter
            [value]="currentValue()"
            [threshold]="counterThreshold()"
            [unit]="item().habit.unit ?? ''"
            (valueChange)="changeValue.emit($event)"
          />

          @if (isPeriodHabit()) {
            <div data-testid="habit-row-period-progress" class="flex flex-col gap-1 pt-0.5">
              <div class="flex items-center justify-between font-mono text-[10px] leading-none">
                <span
                  class="font-semibold"
                  [style.color]="isCompleted() ? 'var(--accent-color)' : 'var(--text-muted)'"
                >
                  {{ periodCurrentValue() }}/{{ periodTargetValue() }}@if (item().habit.unit) { {{ item().habit.unit }}}
                </span>
                <span class="uppercase text-[var(--text-muted)]">{{ periodShortLabel() }}</span>
              </div>
              <div class="h-1 w-full overflow-hidden rounded-full bg-[rgba(238,227,225,0.12)]">
                <div
                  class="h-full rounded-full transition-all duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  [style.width.%]="periodPercent()"
                  [style.background-color]="isCompleted() ? 'var(--accent-color)' : 'color-mix(in srgb, var(--accent-color) 72%, var(--surface-aux))'"
                ></div>
              </div>
            </div>
          }
        </div>
      }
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

  readonly periodProgress = computed(() => this.item().periodProgress ?? null);
  readonly isPeriodHabit = computed(() => this.item().habit.recurrence !== 'DAILY');
  readonly isCompleted = computed(
    () => this.periodProgress()?.completed ?? this.item().entry?.completed ?? false,
  );
  readonly currentValue = computed(() => this.item().entry?.value ?? 0);
  readonly periodCurrentValue = computed(
    () => this.periodProgress()?.currentValue ?? this.currentValue(),
  );
  readonly periodTargetValue = computed(
    () => this.periodProgress()?.targetValue ?? this.item().habit.targetThreshold,
  );
  readonly periodPercent = computed(() =>
    Math.min(100, Math.round((this.periodCurrentValue() / Math.max(1, this.periodTargetValue())) * 100)),
  );
  readonly counterThreshold = computed(() => {
    if (!this.isPeriodHabit()) {
      return this.item().habit.targetThreshold;
    }
    const otherDays = Math.max(0, this.periodCurrentValue() - this.currentValue());
    return Math.max(1, this.periodTargetValue() - otherDays);
  });
  readonly periodShortLabel = computed(() => {
    const t = this.i18n.t().habits;
    return this.item().habit.recurrence === 'MONTHLY' ? t.periodMonthShort : t.periodWeekShort;
  });
  readonly streakSuffix = computed(() => {
    const t = this.i18n.t().habits;
    const rec = this.item().habit.recurrence;
    if (rec === 'WEEKLY') return t.streakUnitWeek;
    if (rec === 'MONTHLY') return t.streakUnitMonth;
    return t.streakUnitDay;
  });
  readonly currentStreak = computed(() => this.item().monthlyStats.currentStreak);
}
