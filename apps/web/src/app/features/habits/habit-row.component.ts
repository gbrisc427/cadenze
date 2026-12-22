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
      class="group rounded-2xl border-[1.5px] bg-[var(--bg-card)] p-3.5 transition-colors duration-[220ms]"
      [style.border-color]="isCompleted() ? 'var(--accent-color)' : 'var(--border-subtle)'"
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
            <span class="truncate text-xs font-semibold text-[var(--text-primary)]">
              {{ item().habit.name }}
            </span>
          </button>

          <div class="flex shrink-0 items-center gap-1.5">
            <div class="pointer-events-none flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
              <button
                type="button"
                (click)="edit.emit()"
                title="Edit"
                class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <app-line-icon name="edit" [size]="13" />
              </button>
              <button
                type="button"
                data-testid="habit-remove-btn"
                (click)="remove.emit()"
                title="Archive / Delete"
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
              <span>{{ currentStreak() }}d</span>
            </span>
          </div>
        </div>
      } @else {
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <p class="min-w-0 truncate text-xs font-semibold text-[var(--text-primary)]">
              {{ item().habit.name }}
            </p>
            <div class="flex shrink-0 items-center gap-1.5">
              <div class="pointer-events-none flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
                <button
                  type="button"
                  (click)="edit.emit()"
                  title="Edit"
                  class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <app-line-icon name="edit" [size]="13" />
                </button>
                <button
                  type="button"
                  data-testid="habit-remove-btn"
                  (click)="remove.emit()"
                  title="Archive / Delete"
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
                <span>{{ currentStreak() }}d</span>
              </span>
            </div>
          </div>

          <app-rolling-counter
            [value]="currentValue()"
            [threshold]="item().habit.targetThreshold"
            [unit]="item().habit.unit ?? ''"
            (valueChange)="changeValue.emit($event)"
          />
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

  readonly isCompleted = computed(() => this.item().entry?.completed ?? false);
  readonly currentValue = computed(() => this.item().entry?.value ?? 0);
  readonly currentStreak = computed(() => this.item().monthlyStats.currentStreak);
}
