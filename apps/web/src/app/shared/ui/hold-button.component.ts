import { Component, OnDestroy, input, output, signal } from '@angular/core';

/**
 * Boton de confirmacion por pulsacion sostenida inspirado en `kokonutui.com/docs/buttons/hold-button`.
 * Previene borrados accidentales rellenando la barra de progreso de izquierda a derecha.
 */
@Component({
  selector: 'app-hold-button',
  standalone: true,
  template: `
    <button
      type="button"
      [attr.data-testid]="testId()"
      (pointerdown)="startHold($event)"
      (pointerup)="cancelHold()"
      (pointerleave)="cancelHold()"
      (pointercancel)="cancelHold()"
      (keydown.space)="startHold($event)"
      (keyup.space)="cancelHold()"
      [style.border-color]="isHolding() ? '#DC2626' : 'var(--border-strong)'"
      [attr.title]="label()"
      class="relative inline-flex min-w-0 max-w-full cursor-pointer select-none items-center justify-center overflow-hidden whitespace-nowrap border-[1.5px] bg-[var(--bg-primary)] font-bold uppercase tracking-wider text-[var(--text-primary)] outline-none transition-transform duration-[140ms] focus-visible:ring-2 focus-visible:ring-red-500 active:scale-[0.98]"
      [class]="compact()
        ? 'rounded-lg px-2 py-1 text-[10px] @[275px]:rounded-xl @[275px]:px-3 @[275px]:py-1.5 @[275px]:text-[11px]'
        : 'rounded-xl px-3 py-2 text-[11px]'"
    >
      <span
        aria-hidden="true"
        class="pointer-events-none absolute inset-y-0 left-0"
        style="background-color: #DC2626"
        [style.width.%]="progress()"
      ></span>
      <span
        class="relative z-10 transition-colors duration-100"
        [style.color]="'var(--text-primary)'"
      >
        @if (iconLabel() && shortLabel()) {
          @if (isHolding()) {
            <span class="hidden @[185px]:inline">{{ holdingLabel() }}</span>
            <span class="@[185px]:hidden">...</span>
          } @else {
            <span class="hidden @[275px]:inline">{{ label() }}</span>
            <span class="hidden @[185px]:inline @[275px]:hidden">{{ shortLabel() }}</span>
            <span class="@[185px]:hidden">{{ iconLabel() }}</span>
          }
        } @else {
          {{ isHolding() ? holdingLabel() : label() }}
        }
      </span>
    </button>
  `,
})
export class HoldButtonComponent implements OnDestroy {
  readonly label = input.required<string>();
  readonly shortLabel = input<string | null>(null);
  readonly iconLabel = input<string | null>(null);
  readonly compact = input<boolean>(false);
  readonly holdingLabel = input<string>('...');
  readonly durationMs = input<number>(1100);
  readonly testId = input<string>('hold-confirm-btn');

  readonly confirmed = output<void>();

  readonly isHolding = signal(false);
  readonly progress = signal(0);

  private rafId: number | null = null;
  private startTime = 0;

  ngOnDestroy(): void {
    this.stopFrame();
  }

  startHold(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    if (this.isHolding()) {
      return;
    }

    this.isHolding.set(true);
    this.progress.set(0);
    this.startTime = performance.now();

    const step = (now: number): void => {
      if (!this.isHolding()) return;
      const elapsed = now - this.startTime;
      const pct = Math.min(100, (elapsed / Math.max(100, this.durationMs())) * 100);
      this.progress.set(pct);

      if (pct >= 100) {
        this.isHolding.set(false);
        this.progress.set(0);
        this.rafId = null;
        this.confirmed.emit();
        return;
      }

      this.rafId = requestAnimationFrame(step);
    };

    this.rafId = requestAnimationFrame(step);
  }

  cancelHold(): void {
    if (!this.isHolding() && this.progress() === 0) {
      return;
    }
    this.isHolding.set(false);
    this.progress.set(0);
    this.stopFrame();
  }

  private stopFrame(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
