import { Component, computed, inject, input, output } from '@angular/core';
import type {
  HabitAnalyticsSummary,
  HabitDayItem,
  HabitHeatmapRange,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { RollingCounterComponent } from '../../shared/ui/rolling-counter.component';
import { RollingNumberComponent } from '../../shared/ui/rolling-number.component';
import {
  buildHabitMiniHeatmap,
  clampHeatmapRangeForRecurrence,
  complianceTextColor,
  computeHabitPeriodMetrics,
  individualLevelColor,
} from './habits-heatmap.helper';

@Component({
  selector: 'app-habit-card',
  standalone: true,
  imports: [LineIconComponent, RollingCounterComponent, RollingNumberComponent],
  host: { class: 'block h-full' },
  template: `
    <article
      class="glass-card @container group flex h-full min-h-[144px] flex-col justify-between gap-2.5 rounded-2xl p-3 @[260px]:gap-4 @[260px]:p-4"
      [class.opacity-85]="dragging()"
      [class.scale-[0.99]]="dragging()"
      [class.shadow-xl]="dragging()"
      [class.ring-2]="dragging()"
      [class.ring-[var(--accent-color)]]="dragging()"
      [style.border-color]="isCompleted() ? 'var(--accent-color)' : null"
    >
      <!-- Top row: input (left) + mini-heatmap (right) -->
      <div class="flex items-start justify-between gap-2 @[260px]:gap-4">
        <div class="min-w-0 shrink-0 pt-0.5">
          @if (item().habit.modality === 'BOOLEAN') {
            <div class="flex flex-col gap-1.5">
              <button
                type="button"
                data-testid="habit-bool-toggle"
                (click)="toggleBoolean.emit(!isCompleted())"
                class="flex cursor-pointer items-center gap-2.5 text-left"
                [attr.aria-label]="item().habit.name"
              >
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
              </button>
              @if (isPeriodHabit()) {
                <span
                  data-testid="habit-period-status"
                  class="font-mono text-[10px] leading-tight"
                  [style.color]="isCompleted() ? 'var(--accent-color)' : 'var(--text-muted)'"
                >
                  {{ periodBooleanCaption() }}
                </span>
              }
            </div>
          } @else {
            <div class="flex flex-col gap-1.5">
              <app-rolling-counter
                [value]="currentValue()"
                [threshold]="counterThreshold()"
                [unit]="item().habit.unit ?? ''"
                (valueChange)="changeValue.emit($event)"
              />
              @if (isPeriodHabit()) {
                <div data-testid="habit-period-progress" class="flex min-w-[140px] flex-col gap-1">
                  <div class="flex items-center justify-between gap-2 font-mono text-[10px] leading-none">
                    <span
                      class="font-semibold"
                      [style.color]="isCompleted() ? 'var(--accent-color)' : 'var(--text-primary)'"
                    >
                      {{ periodCurrentValue() }} / {{ periodTargetValue() }}@if (item().habit.unit) { {{ item().habit.unit }}}
                    </span>
                    <span class="uppercase text-[var(--text-muted)]">{{ periodShortLabel() }}</span>
                  </div>
                  <div class="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(238,227,225,0.12)]">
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

        <!-- Unified calendar mini-heatmap -->
        <div class="flex min-w-0 flex-1 justify-end">
          @if (miniHeatmap().range === 'WEEK') {
            <div
              class="flex items-center gap-1 @[250px]:gap-1.5"
              [attr.aria-label]="i18n.t().habits.rangeWeek"
            >
              @for (cell of miniHeatmap().cells; track cell.date) {
                <div class="flex flex-col items-center gap-1" [title]="cell.date + ' · ' + cell.value">
                  <span
                    class="block h-3.5 w-3.5 rounded-[4px] border-[1.5px] transition-colors @[250px]:h-5 @[250px]:w-5 @[250px]:rounded-md"
                    [style.background]="cellColor(cell.level)"
                    [style.border-color]="cell.isSelected ? '#EEE3E1' : 'transparent'"
                    [class.opacity-25]="cell.isFuture"
                  ></span>
                  <span
                    class="font-mono text-[9px] leading-none"
                    [class.text-[var(--accent-color)]]="cell.isSelected"
                    [class.text-[var(--text-muted)]]="!cell.isSelected"
                  >
                    {{ cell.shortDay }}
                  </span>
                </div>
              }
            </div>
          } @else if (miniHeatmap().range === 'MONTH') {
            <div
              class="grid grid-cols-7 gap-1"
              [attr.aria-label]="i18n.t().habits.rangeMonth"
            >
              @for (blank of offsetBlanks(); track blank) {
                <span class="h-2.5 w-2.5"></span>
              }
              @for (cell of miniHeatmap().cells; track cell.date) {
                <span
                  [title]="cell.date + ' · ' + cell.value"
                  class="block h-2.5 w-2.5 rounded-[3px] border transition-colors"
                  [style.background]="cellColor(cell.level)"
                  [style.border-color]="
                    isPeriodHabit()
                      ? cell.isLoggedDay
                        ? '#EEE3E1'
                        : cell.isSelected
                          ? 'rgba(238,227,225,0.45)'
                          : 'transparent'
                      : cell.isSelected
                        ? '#EEE3E1'
                        : 'transparent'
                  "
                  [class.opacity-25]="cell.isFuture && !cell.isPeriodCompleted"
                ></span>
              }
            </div>
          } @else {
            <svg
              [attr.viewBox]="'0 0 ' + yearViewWidth() + ' 31'"
              class="h-auto w-full max-w-[230px]"
              role="img"
              [attr.aria-label]="i18n.t().habits.rangeYear"
            >
              @for (cell of miniHeatmap().cells; track cell.date) {
                <rect
                  [attr.x]="(cell.col ?? 0) * 4.5"
                  [attr.y]="(cell.row ?? 0) * 4.5"
                  width="3.5"
                  height="3.5"
                  rx="0.9"
                  [attr.fill]="cellColor(cell.level)"
                  [attr.stroke]="
                    isPeriodHabit()
                      ? cell.isLoggedDay
                        ? '#EEE3E1'
                        : cell.isSelected
                          ? 'rgba(238,227,225,0.5)'
                          : 'none'
                      : cell.isSelected
                        ? '#EEE3E1'
                        : 'none'
                  "
                  [attr.stroke-width]="
                    isPeriodHabit()
                      ? cell.isLoggedDay
                        ? 0.95
                        : cell.isSelected
                          ? 0.7
                          : 0
                      : cell.isSelected
                        ? 0.9
                        : 0
                  "
                  [class.opacity-20]="cell.isFuture && !cell.isPeriodCompleted"
                >
                  <title>{{ cell.date }} · {{ cell.value }}</title>
                </rect>
              }
            </svg>
          }
        </div>
      </div>

      <!-- Bottom row: name + hover actions (left) + streak (right) -->
      <div class="flex items-end justify-between gap-3 pt-1">
        <div class="flex min-w-0 items-center gap-2">
          <span
            class="cursor-grab text-[var(--text-muted)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 active:cursor-grabbing"
            [title]="i18n.t().habits.dragToReorder"
          >
            <app-line-icon name="drag" [size]="12" />
          </span>
          <div class="min-w-0">
            <p class="truncate text-sm font-bold text-[var(--text-primary)]">
              {{ item().habit.name }}
            </p>
            <p class="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              {{ item().habit.recurrence }}
            </p>
          </div>

          @if (showActions()) {
            <div class="pointer-events-none flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
              <button
                type="button"
                (click)="edit.emit()"
                [title]="i18n.t().habits.editHabit"
                class="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <app-line-icon name="edit" [size]="13" />
              </button>
              <button
                type="button"
                data-testid="habit-remove-btn"
                (click)="remove.emit()"
                [title]="i18n.t().habits.archiveAction"
                class="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <app-line-icon name="trash" [size]="13" />
              </button>
            </div>
          }
        </div>

        <div class="flex shrink-0 flex-wrap items-center justify-end gap-2 font-mono text-[11px]">
          <span
            data-testid="habit-compliance-metric"
            class="group/metric relative inline-flex items-baseline font-bold"
            [style.color]="complianceColor()"
          >
            <app-rolling-number [value]="periodMetrics().complianceRate" suffix="%" />
            <span class="glass-tooltip pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)] opacity-0 transition-opacity duration-150 group-hover/metric:opacity-100">
              {{ i18n.t().habits.complianceLabel }}
            </span>
          </span>

          @if (item().habit.modality === 'DISCRETE') {
            <span class="group/metric relative inline-flex items-baseline gap-0.5 text-[var(--text-muted)]">
              <span class="opacity-65">Ø</span>
              <app-rolling-number [value]="periodMetrics().average" [decimals]="1" />
              <span class="glass-tooltip pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)] opacity-0 transition-opacity duration-150 group-hover/metric:opacity-100">
                {{ i18n.t().habits.avgShort }}
              </span>
            </span>
            <span class="group/metric relative inline-flex items-baseline gap-0.5 text-[var(--text-muted)]">
              <span class="opacity-65">↓</span>
              <app-rolling-number [value]="periodMetrics().min" />
              <span class="glass-tooltip pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)] opacity-0 transition-opacity duration-150 group-hover/metric:opacity-100">
                {{ i18n.t().habits.minShort }}
              </span>
            </span>
            <span class="group/metric relative inline-flex items-baseline gap-0.5 text-[var(--text-muted)]">
              <span class="opacity-65">↑</span>
              <app-rolling-number [value]="periodMetrics().max" />
              <span class="glass-tooltip pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)] opacity-0 transition-opacity duration-150 group-hover/metric:opacity-100">
                {{ i18n.t().habits.maxShort }}
              </span>
            </span>
          }

          <span
            data-testid="habit-streak-badge"
            class="group/metric relative inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-bold transition-colors"
            [style.background-color]="isCompleted() ? 'var(--surface-aux)' : 'transparent'"
            [style.color]="isCompleted() ? 'var(--text-primary)' : 'var(--text-muted)'"
          >
            @if (currentStreak() > 0) {
              <app-line-icon
                data-testid="habit-streak-flame"
                name="flame"
                [size]="12"
                [animated]="isCompleted()"
                [style.color]="isCompleted() ? 'var(--accent-color)' : 'var(--text-muted)'"
              />
            }
            <app-rolling-number [value]="currentStreak()" [suffix]="streakSuffix()" />
            <span class="glass-tooltip pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)] opacity-0 transition-opacity duration-150 group-hover/metric:opacity-100">
              {{ i18n.t().habits.streakLabel }}
            </span>
          </span>
        </div>
      </div>
    </article>
  `,
})
export class HabitCardComponent {
  readonly i18n = inject(I18nService);

  readonly item = input.required<HabitDayItem>();
  readonly summary = input<HabitAnalyticsSummary | null>(null);
  readonly heatmapRange = input<HabitHeatmapRange>('WEEK');
  readonly selectedDate = input.required<string>();
  readonly todayDate = input.required<string>();
  readonly dragging = input<boolean>(false);
  readonly showActions = input<boolean>(true);

  readonly toggleBoolean = output<boolean>();
  readonly changeValue = output<number>();
  readonly edit = output<void>();
  readonly remove = output<void>();

  protected readonly Math = Math;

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
  readonly periodBooleanCaption = computed(() => {
    const t = this.i18n.t().habits;
    const isMonth = this.item().habit.recurrence === 'MONTHLY';
    if (!this.isCompleted()) {
      return isMonth ? t.periodThisMonth : t.periodThisWeek;
    }
    const doneOn = this.periodProgress()?.completedOnDate;
    const label = isMonth ? t.doneThisMonth : t.doneThisWeek;
    return doneOn ? `${label} · ${doneOn.slice(8, 10)}/${doneOn.slice(5, 7)}` : label;
  });
  readonly streakSuffix = computed(() => {
    const t = this.i18n.t().habits;
    const rec = this.item().habit.recurrence;
    if (rec === 'WEEKLY') return t.streakUnitWeek;
    if (rec === 'MONTHLY') return t.streakUnitMonth;
    return t.streakUnitDay;
  });
  readonly currentStreak = computed(() => this.item().monthlyStats.currentStreak);

  readonly effectiveHeatmapRange = computed(() =>
    clampHeatmapRangeForRecurrence(this.heatmapRange(), this.item().habit.recurrence),
  );

  readonly miniHeatmap = computed(() =>
    buildHabitMiniHeatmap(
      this.summary(),
      this.effectiveHeatmapRange(),
      this.selectedDate(),
      this.todayDate(),
      this.i18n.language(),
      this.item().habit,
    ),
  );

  readonly periodMetrics = computed(() =>
    computeHabitPeriodMetrics(
      this.item().habit,
      this.summary(),
      this.effectiveHeatmapRange(),
      this.selectedDate(),
      this.todayDate(),
    ),
  );

  readonly complianceColor = computed(() =>
    complianceTextColor(this.periodMetrics().complianceRate),
  );

  readonly offsetBlanks = computed(() =>
    Array.from({ length: this.miniHeatmap().offsetBlanks }, (_, i) => i),
  );

  readonly yearViewWidth = computed(() => Math.max(100, this.miniHeatmap().totalCols * 4.5));

  cellColor(level: number): string {
    return individualLevelColor(level);
  }
}
