import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import type { StateChartRange, StateDefinition } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';

export interface StateFormPayload {
  id?: string;
  name: string;
  minScale: number;
  maxScale: number;
  decimalPlaces: number;
  unit?: string;
  chartRange?: StateChartRange;
}

@Component({
  selector: 'app-state-form-modal',
  standalone: true,
  template: `
    @if (inline()) {
      <form
        novalidate
        data-testid="state-form-modal"
        class="space-y-3"
        (submit)="$event.preventDefault(); onSubmit()"
      >
        <label class="block space-y-1">
          <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().states.nameLabel }}</span>
          <input
            type="text"
            data-testid="state-form-name"
            [value]="name()"
            (input)="name.set(readInputValue($event))"
            [placeholder]="i18n.t().states.namePlaceholder"
            class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
          />
        </label>

        <div class="grid grid-cols-2 gap-2.5">
          <label class="block space-y-1">
            <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().states.minScaleLabel }}</span>
            <input
              type="text"
              inputmode="decimal"
              data-testid="state-form-min"
              [value]="minScale()"
              (input)="minScale.set(readInputValue($event))"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>

          <label class="block space-y-1">
            <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().states.maxScaleLabel }}</span>
            <input
              type="text"
              inputmode="decimal"
              data-testid="state-form-max"
              [value]="maxScale()"
              (input)="maxScale.set(readInputValue($event))"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 px-3 py-2">
          <label class="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]">
            <input
              type="checkbox"
              data-testid="state-form-allow-decimals"
              [checked]="allowDecimals()"
              (change)="onToggleDecimals($event)"
              class="h-3.5 w-3.5 cursor-pointer accent-[var(--accent-color)]"
            />
            <span>{{ i18n.t().states.allowDecimalsLabel }}</span>
          </label>

          @if (allowDecimals()) {
            <label class="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <span>{{ i18n.t().states.decimalPlacesLabel }}</span>
              <input
                type="number"
                min="1"
                max="4"
                step="1"
                data-testid="state-form-decimals"
                [value]="decimalPlaces()"
                (input)="decimalPlaces.set(readInputValue($event))"
                class="w-12 rounded border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-center font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
          }
        </div>

        <label class="block space-y-1">
          <span class="text-[11px] font-medium text-[var(--text-muted)]">{{ i18n.t().states.unitLabel }}</span>
          <input
            type="text"
            data-testid="state-form-unit"
            [value]="unit()"
            (input)="unit.set(readInputValue($event))"
            [placeholder]="i18n.t().states.unitPlaceholder"
            class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
          />
        </label>

        @if (error() || externalError()) {
          <p
            data-testid="state-form-error"
            class="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]"
          >
            {{ error() || externalError() }}
          </p>
        }

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().states.cancel }}
          </button>
          <button
            type="submit"
            data-testid="state-form-submit"
            [disabled]="saving()"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold hover:opacity-90 disabled:opacity-50"
          >
            {{ i18n.t().states.save }}
          </button>
        </div>
      </form>
    } @else {
      <div
        data-testid="state-form-modal"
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
            {{ state() ? i18n.t().states.editState : i18n.t().states.newState }}
          </h3>

          <label class="block space-y-1">
            <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().states.nameLabel }}</span>
            <input
              type="text"
              data-testid="state-form-name"
              [value]="name()"
              (input)="name.set(readInputValue($event))"
              [placeholder]="i18n.t().states.namePlaceholder"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>

          <div class="grid grid-cols-2 gap-3">
            <label class="block space-y-1">
              <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().states.minScaleLabel }}</span>
              <input
                type="text"
                inputmode="decimal"
                data-testid="state-form-min"
                [value]="minScale()"
                (input)="minScale.set(readInputValue($event))"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>

            <label class="block space-y-1">
              <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().states.maxScaleLabel }}</span>
              <input
                type="text"
                inputmode="decimal"
                data-testid="state-form-max"
                [value]="maxScale()"
                (input)="maxScale.set(readInputValue($event))"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 px-3 py-2.5">
            <label class="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                data-testid="state-form-allow-decimals"
                [checked]="allowDecimals()"
                (change)="onToggleDecimals($event)"
                class="h-3.5 w-3.5 cursor-pointer accent-[var(--accent-color)]"
              />
              <span>{{ i18n.t().states.allowDecimalsLabel }}</span>
            </label>

            @if (allowDecimals()) {
              <label class="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span>{{ i18n.t().states.decimalPlacesLabel }}</span>
                <input
                  type="number"
                  min="1"
                  max="4"
                  step="1"
                  data-testid="state-form-decimals"
                  [value]="decimalPlaces()"
                  (input)="decimalPlaces.set(readInputValue($event))"
                  class="w-14 rounded border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-center font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                />
              </label>
            }
          </div>

          <label class="block space-y-1">
            <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().states.unitLabel }}</span>
            <input
              type="text"
              data-testid="state-form-unit"
              [value]="unit()"
              (input)="unit.set(readInputValue($event))"
              [placeholder]="i18n.t().states.unitPlaceholder"
              class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>

          @if (state()) {
            <label class="block space-y-1">
              <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().states.chartRangeLabel }}</span>
              <select
                data-testid="state-chart-range-select"
                [value]="chartRange()"
                (change)="setChartRange(readInputValue($event))"
                class="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              >
                <option value="WEEK">{{ i18n.t().states.rangeWeek }}</option>
                <option value="MONTH">{{ i18n.t().states.rangeMonth }}</option>
                <option value="YEAR">{{ i18n.t().states.rangeYear }}</option>
              </select>
            </label>
          }

          @if (error() || externalError()) {
            <p
              data-testid="state-form-error"
              class="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-1.5 text-[11px] text-[var(--text-primary)]"
            >
              {{ error() || externalError() }}
            </p>
          }

          <div class="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="cancel.emit()"
              class="cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {{ i18n.t().states.cancel }}
            </button>
            <button
              type="submit"
              data-testid="state-form-submit"
              [disabled]="saving()"
              style="background-color: var(--accent-color); color: var(--bg-primary)"
              class="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold hover:opacity-90 disabled:opacity-50"
            >
              {{ i18n.t().states.save }}
            </button>
          </div>
        </form>
      </div>
    }
  `,
})
export class StateFormModalComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly state = input<StateDefinition | null>(null);
  readonly saving = input<boolean>(false);
  readonly externalError = input<string | null>(null);
  readonly inline = input<boolean>(false);

  readonly save = output<StateFormPayload>();
  readonly cancel = output<void>();

  readonly error = signal<string | null>(null);
  readonly name = signal('');
  readonly minScale = signal('0');
  readonly maxScale = signal('10');
  readonly allowDecimals = signal(false);
  readonly decimalPlaces = signal('1');
  readonly unit = signal('');
  readonly chartRange = signal<StateChartRange>('MONTH');

  ngOnInit(): void {
    const existing = this.state();
    if (existing) {
      this.name.set(existing.name);
      this.minScale.set(String(existing.minScale));
      this.maxScale.set(String(existing.maxScale));
      const existingDecimals = existing.decimalPlaces ?? 0;
      this.allowDecimals.set(existingDecimals > 0);
      this.decimalPlaces.set(String(existingDecimals > 0 ? existingDecimals : 1));
      this.unit.set(existing.unit ?? '');
      this.chartRange.set(existing.chartRange ?? 'MONTH');
    }
  }

  readInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  onToggleDecimals(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.allowDecimals.set(checked);
    if (checked && Number(this.decimalPlaces()) < 1) {
      this.decimalPlaces.set('1');
    }
  }

  setChartRange(value: string): void {
    if (value === 'WEEK' || value === 'YEAR') {
      this.chartRange.set(value);
      return;
    }
    this.chartRange.set('MONTH');
  }

  onSubmit(): void {
    const trimmed = this.name().trim();
    if (!trimmed) {
      this.error.set(
        this.i18n.language() === 'en'
          ? 'Please enter a name for the state.'
          : 'Introduce un nombre para el estado.',
      );
      return;
    }

    const minVal = this.parseDecimal(this.minScale());
    const maxVal = this.parseDecimal(this.maxScale());
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal) || minVal >= maxVal) {
      this.error.set(this.i18n.t().states.scaleError);
      return;
    }

    const places = this.allowDecimals()
      ? Math.max(1, Math.min(4, Math.trunc(Number(this.decimalPlaces()) || 1)))
      : 0;

    this.error.set(null);
    this.save.emit({
      id: this.state()?.id,
      name: trimmed,
      minScale: minVal,
      maxScale: maxVal,
      decimalPlaces: places,
      unit: this.unit().trim() || undefined,
      chartRange: this.state() ? this.chartRange() : undefined,
    });
  }

  private parseDecimal(raw: string): number {
    const normalized = raw.trim().replace(',', '.');
    if (normalized === '') return Number.NaN;
    return Number(normalized);
  }
}
