import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import type { StateDefinition } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';

export interface StateFormPayload {
  id?: string;
  name: string;
  minScale: number;
  maxScale: number;
  unit?: string;
}

@Component({
  selector: 'app-state-form-modal',
  standalone: true,
  template: `
    <div
      data-testid="state-form-modal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      (click)="cancel.emit()"
    >
      <form
        novalidate
        class="w-full max-w-md space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-2xl"
        (click)="$event.stopPropagation()"
        (submit)="$event.preventDefault(); onSubmit()"
      >
        <h3 class="text-sm font-semibold text-[var(--text-primary)]">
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
            class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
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
              class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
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
              class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>
        </div>

        <label class="block space-y-1">
          <span class="text-[11px] text-[var(--text-muted)]">{{ i18n.t().states.unitLabel }}</span>
          <input
            type="text"
            data-testid="state-form-unit"
            [value]="unit()"
            (input)="unit.set(readInputValue($event))"
            [placeholder]="i18n.t().states.unitPlaceholder"
            class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
          />
        </label>

        @if (error() || externalError()) {
          <p data-testid="state-form-error" class="text-[11px] text-red-300">
            {{ error() || externalError() }}
          </p>
        }

        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            (click)="cancel.emit()"
            class="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {{ i18n.t().states.cancel }}
          </button>
          <button
            type="submit"
            data-testid="state-form-submit"
            [disabled]="saving()"
            style="background-color: var(--accent-color); color: var(--bg-primary)"
            class="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {{ i18n.t().states.save }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class StateFormModalComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly state = input<StateDefinition | null>(null);
  readonly saving = input<boolean>(false);
  readonly externalError = input<string | null>(null);

  readonly save = output<StateFormPayload>();
  readonly cancel = output<void>();

  readonly error = signal<string | null>(null);
  readonly name = signal('');
  readonly minScale = signal('0');
  readonly maxScale = signal('10');
  readonly unit = signal('');

  ngOnInit(): void {
    const existing = this.state();
    if (existing) {
      this.name.set(existing.name);
      this.minScale.set(String(existing.minScale));
      this.maxScale.set(String(existing.maxScale));
      this.unit.set(existing.unit ?? '');
    }
  }

  readInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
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

    this.error.set(null);
    this.save.emit({
      id: this.state()?.id,
      name: trimmed,
      minScale: minVal,
      maxScale: maxVal,
      unit: this.unit().trim() || undefined,
    });
  }

  private parseDecimal(raw: string): number {
    const normalized = raw.trim().replace(',', '.');
    if (normalized === '') return Number.NaN;
    return Number(normalized);
  }
}
