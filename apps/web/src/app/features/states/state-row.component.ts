import { Component, computed, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { StateDayItem } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { WakeSliderComponent } from '../../shared/ui/wake-slider.component';

@Component({
  selector: 'app-state-row',
  standalone: true,
  imports: [FormsModule, LineIconComponent, WakeSliderComponent],
  host: { class: 'block' },
  template: `
    <div
      class="group rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 transition-colors duration-[220ms] hover:border-[var(--border-strong)]"
      [class.omitted-pattern]="isOmitted()"
      [class.opacity-75]="isOmitted()"
    >
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate text-xs font-semibold text-[var(--text-primary)]">
              {{ item().state.name }}
            </span>

            @if (isOmitted()) {
              <span
                data-testid="state-omitted-badge"
                class="shrink-0 rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-muted)]"
              >
                {{ i18n.t().states.omittedBadge }}
              </span>
            } @else {
              <span class="shrink-0 font-mono text-xs font-bold text-[var(--accent-color)]">
                {{ formatValue(currentValue()) }}@if (item().state.unit) {<span class="text-[10px] font-normal text-[var(--text-muted)]">{{ item().state.unit }}</span>}
              </span>
            }
          </div>

          <div class="mt-2 flex items-center gap-2">
            <!-- Bencho wake-slider -->
            <app-wake-slider
              [min]="item().state.minScale"
              [max]="item().state.maxScale"
              [step]="step()"
              [value]="currentValue()"
              [decimalPlaces]="decimalPlaces()"
              (valueChange)="onNumericChange($event)"
            />

            <input
              type="number"
              data-testid="state-value-input"
              [min]="item().state.minScale"
              [max]="item().state.maxScale"
              [step]="step()"
              [ngModel]="isOmitted() ? '' : formatValue(currentValue())"
              (ngModelChange)="onNumericChange($event)"
              placeholder="—"
              class="w-12 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-1.5 py-1 text-center font-mono text-[11px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
            <button
              type="button"
              data-testid="state-omit-btn"
              (click)="changeValue.emit(null)"
              [title]="i18n.t().states.omitAction + ' (null)'"
              [class.text-[var(--accent-color)]]="isOmitted()"
              [class.border-[var(--accent-color)]]="isOmitted()"
              class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-[var(--border-subtle)] font-mono text-xs font-bold text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
            >
              ∅
            </button>
          </div>
        </div>

        <div class="pointer-events-none flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100">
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
            data-testid="state-remove-btn"
            (click)="remove.emit()"
            title="Archive / Delete"
            class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="trash" [size]="13" />
          </button>
        </div>
      </div>

      <div class="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
        <span>
          {{ i18n.t().states.avgLabel }}
          {{ item().monthlyStats.average !== null ? formatAverage(item().monthlyStats.average) : '—' }}
        </span>
        <span>
          @if (item().monthlyStats.recordedDays > 0) {
            {{ formatValue(item().monthlyStats.min) }}–{{ formatValue(item().monthlyStats.max) }} · {{ item().monthlyStats.recordedDays }}d
          } @else {
            0d
          }
        </span>
      </div>
    </div>
  `,
})
export class StateRowComponent {
  readonly i18n = inject(I18nService);
  readonly item = input.required<StateDayItem>();

  readonly changeValue = output<number | null>();
  readonly edit = output<void>();
  readonly remove = output<void>();

  readonly decimalPlaces = computed(() =>
    Math.max(0, Math.min(4, this.item().state.decimalPlaces ?? 0)),
  );
  readonly step = computed(() => 1 / 10 ** this.decimalPlaces());

  readonly isOmitted = computed(
    () => this.item().entry === null || this.item().entry?.value === null,
  );
  readonly currentValue = computed(() => this.item().entry?.value ?? null);

  formatValue(value: number | null): string {
    if (value === null) return '—';
    const places = this.decimalPlaces();
    const factor = 10 ** places;
    return String(Math.round(value * factor) / factor);
  }

  formatAverage(value: number | null): string {
    if (value === null) return '—';
    const places = Math.max(1, this.decimalPlaces());
    const factor = 10 ** places;
    return String(Math.round(value * factor) / factor);
  }

  onNumericChange(raw: number | string | null): void {
    if (raw === '' || raw === null || raw === undefined) {
      this.changeValue.emit(null);
      return;
    }
    const parsed = Number(String(raw).replace(',', '.'));
    if (Number.isNaN(parsed)) return;

    const factor = 10 ** this.decimalPlaces();
    this.changeValue.emit(Math.round(parsed * factor) / factor);
  }
}
