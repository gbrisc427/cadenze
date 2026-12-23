import { Component, computed, input, output, signal } from '@angular/core';

/**
 * Input con etiqueta flotante inspirada en `bencho.dev/blocks/label-input`.
 * La etiqueta usa la tipografia secundaria (`font-mono` / Source Code Pro) y
 * flota suavemente hacia el borde superior al enfocar o contener valor.
 */
@Component({
  selector: 'app-floating-input',
  standalone: true,
  host: { class: 'block w-full' },
  template: `
    <div class="relative w-full">
      @if (multiline()) {
        <textarea
          [rows]="rows()"
          [value]="value()"
          [disabled]="disabled()"
          [attr.maxlength]="maxLength()"
          [attr.data-testid]="testId()"
          [placeholder]="floated() ? placeholder() : ''"
          (focus)="focused.set(true)"
          (blur)="focused.set(false)"
          (input)="onInput($event)"
          class="w-full resize-none rounded-xl border-[1.5px] bg-[var(--bg-primary)] px-3 py-2.5 text-xs text-[var(--text-primary)] outline-none transition-colors duration-[180ms] disabled:opacity-50"
          [class.font-mono]="monoValue()"
          [class.border-[var(--accent-color)]]="focused()"
          [class.border-[var(--border-subtle)]]="!focused()"
        ></textarea>
      } @else {
        <input
          [type]="type()"
          [value]="value()"
          [disabled]="disabled()"
          [attr.inputmode]="inputMode()"
          [attr.min]="min()"
          [attr.max]="max()"
          [attr.step]="step()"
          [attr.maxlength]="maxLength()"
          [attr.data-testid]="testId()"
          [placeholder]="floated() ? placeholder() : ''"
          (focus)="focused.set(true)"
          (blur)="focused.set(false)"
          (input)="onInput($event)"
          class="w-full rounded-xl border-[1.5px] bg-[var(--bg-primary)] px-3 py-2.5 text-xs text-[var(--text-primary)] outline-none transition-colors duration-[180ms] disabled:opacity-50"
          [class.font-mono]="monoValue()"
          [class.border-[var(--accent-color)]]="focused()"
          [class.border-[var(--border-subtle)]]="!focused()"
        />
      }

      <label
        class="pointer-events-none absolute left-2.5 px-1 font-mono transition-all duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        [class.-top-2]="floated()"
        [class.bg-[var(--bg-primary)]]="floated()"
        [class.text-[9px]]="floated()"
        [class.font-bold]="floated()"
        [class.uppercase]="floated()"
        [class.tracking-wider]="floated()"
        [class.text-[var(--accent-color)]]="floated() && focused()"
        [class.text-[var(--text-muted)]]="!floated() || !focused()"
        [class.top-2.5]="!floated()"
        [class.bg-transparent]="!floated()"
        [class.text-[11px]]="!floated()"
        [class.font-medium]="!floated()"
      >
        {{ label() }}
      </label>

      @if (showCounter() && maxLength()) {
        <span
          class="pointer-events-none absolute -top-2 right-2.5 bg-[var(--bg-primary)] px-1 font-mono text-[9px] font-semibold text-[var(--text-muted)]"
        >
          {{ value().length }} / {{ maxLength() }}
        </span>
      }
    </div>
  `,
})
export class FloatingInputComponent {
  readonly label = input.required<string>();
  readonly value = input<string>('');
  readonly type = input<'text' | 'number'>('text');
  readonly multiline = input<boolean>(false);
  readonly rows = input<number>(3);
  readonly placeholder = input<string>('');
  readonly inputMode = input<string | null>(null);
  readonly min = input<string | number | null>(null);
  readonly max = input<string | number | null>(null);
  readonly step = input<string | number | null>(null);
  readonly maxLength = input<number | null>(null);
  readonly showCounter = input<boolean>(false);
  readonly monoValue = input<boolean>(false);
  readonly testId = input<string | null>(null);
  readonly disabled = input<boolean>(false);

  readonly valueChange = output<string>();

  readonly focused = signal(false);
  readonly floated = computed(() => this.focused() || String(this.value() ?? '').length > 0);

  onInput(event: Event): void {
    const raw = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    const limit = this.maxLength();
    this.valueChange.emit(limit !== null ? raw.slice(0, limit) : raw);
  }
}
