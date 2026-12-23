import { Component, input, output } from '@angular/core';

export interface FilterSelectOption {
  value: string;
  label: string;
}

/**
 * Compact header dropdown with a floating monospace micro-tag embedded on its
 * top-left border (`ORDEN` / `RANGO`) to disambiguate adjacent filter cascades.
 */
@Component({
  selector: 'app-filter-select',
  standalone: true,
  host: { class: 'inline-flex shrink-0' },
  template: `
    <div class="group/select relative inline-flex shrink-0">
      <span
        data-testid="filter-select-label"
        class="pointer-events-none absolute -top-[6px] left-2 z-10 bg-[var(--bg-sidebar)] px-1 font-mono text-[8.5px] font-semibold uppercase leading-none tracking-wider text-[var(--text-muted)] transition-colors group-focus-within/select:text-[var(--accent-color)]"
      >
        {{ label() }}
      </span>
      <select
        [attr.data-testid]="testId()"
        [value]="value()"
        (change)="valueChange.emit($any($event.target).value)"
        class="h-8 cursor-pointer rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] outline-none transition-colors hover:border-[var(--border-strong)] focus:border-[var(--accent-color)]"
      >
        @for (opt of options(); track opt.value) {
          <option [value]="opt.value" [selected]="opt.value === value()">{{ opt.label }}</option>
        }
      </select>
    </div>
  `,
})
export class FilterSelectComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly options = input.required<ReadonlyArray<FilterSelectOption>>();
  readonly testId = input<string>('filter-select');

  readonly valueChange = output<string>();
}
