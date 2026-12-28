import { Component, computed, input } from '@angular/core';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

type NumberToken =
  | { kind: 'digit'; digit: number }
  | { kind: 'char'; char: string };

/**
 * Animated vertical digit-rolling odometer number mirroring `RollingCounterComponent`
 * for live-updating metrics (percentages, streaks, avg/min/max).
 */
@Component({
  selector: 'app-rolling-number',
  standalone: true,
  host: { class: 'inline-flex items-baseline' },
  template: `
    @if (formatted() === null) {
      <span data-testid="rolling-number-empty">—</span>
    } @else {
      <span class="inline-flex items-baseline" [attr.aria-label]="formatted() + suffix()">
        <span class="inline-flex h-[1.15em] items-center overflow-hidden leading-[1.15em]">
          @for (token of tokens(); track $index) {
            @if (token.kind === 'digit') {
              <span class="relative inline-block h-[1.15em] w-[0.62em] overflow-hidden">
                <span
                  class="flex flex-col transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  [style.transform]="'translateY(-' + token.digit * 10 + '%)'"
                >
                  @for (d of digits; track d) {
                    <span class="h-[1.15em] text-center leading-[1.15em]">{{ d }}</span>
                  }
                </span>
              </span>
            } @else {
              <span class="inline-block h-[1.15em] leading-[1.15em]">{{ token.char }}</span>
            }
          }
        </span>
        @if (suffix()) {
          <span
            data-testid="rolling-number-suffix"
            class="leading-none"
            [style.font-size.em]="suffixScale()"
          >{{ suffix() }}</span>
        }
      </span>
    }
  `,
})
export class RollingNumberComponent {
  readonly value = input<number | null>(0);
  readonly decimals = input<number>(0);
  readonly suffix = input<string>('');
  readonly suffixScale = input<number>(1);

  readonly digits = DIGITS;

  readonly formatted = computed((): string | null => {
    const raw = this.value();
    if (raw === null || !Number.isFinite(raw)) {
      return null;
    }
    const places = Math.max(0, Math.min(4, Math.trunc(this.decimals())));
    if (places === 0) {
      return String(Math.round(raw));
    }
    const factor = 10 ** places;
    const rounded = Math.round(raw * factor) / factor;
    return String(rounded);
  });

  readonly tokens = computed((): NumberToken[] => {
    const text = this.formatted();
    if (text === null) return [];
    return text.split('').map((ch) => {
      if (ch >= '0' && ch <= '9') {
        return { kind: 'digit', digit: Number(ch) };
      }
      return { kind: 'char', char: ch };
    });
  });
}
