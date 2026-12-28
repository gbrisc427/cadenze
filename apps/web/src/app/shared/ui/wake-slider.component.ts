import { Component, computed, input, output, signal } from '@angular/core';

const BAR_COUNT = 28;

/**
 * Slider sin pulgar inspirado en `bencho.dev/blocks/wake-slider`:
 * barras verticales coloreadas hasta el valor marcado con estela elastica al arrastrar.
 */
@Component({
  selector: 'app-wake-slider',
  standalone: true,
  template: `
    <div class="relative flex flex-1 items-center">
      <!-- Input nativo accesible para teclado, lectores de pantalla y tests -->
      <input
        type="range"
        data-testid="state-range-input"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [value]="numericValue()"
        (input)="onNativeInput($event)"
        class="sr-only"
      />

      <div
        role="presentation"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp()"
        (pointerleave)="onPointerLeave()"
        (pointercancel)="onPointerUp()"
        class="flex h-8 flex-1 cursor-ew-resize touch-none select-none items-end justify-between gap-[2px] py-1"
      >
        @for (bar of bars(); track bar.index) {
          <span
            class="w-[3px] rounded-full transition-[height,background-color] duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            [style.height.px]="bar.heightPx"
            [style.background-color]="bar.color"
          ></span>
        }
      </div>
    </div>
  `,
})
export class WakeSliderComponent {
  readonly min = input<number>(0);
  readonly max = input<number>(10);
  readonly step = input<number>(1);
  readonly value = input<number | null>(null);
  readonly decimalPlaces = input<number>(0);

  readonly valueChange = output<number>();

  private readonly dragging = signal(false);
  private readonly pointerBarIndex = signal<number | null>(null);

  readonly numericValue = computed(() => {
    const val = this.value();
    return val !== null ? val : this.min();
  });

  private readonly fillRatio = computed(() => {
    if (this.value() === null) {
      return 0;
    }
    const range = Math.max(0.0001, this.max() - this.min());
    return Math.max(0, Math.min(1, (this.numericValue() - this.min()) / range));
  });

  readonly bars = computed(() => {
    const isNull = this.value() === null;
    const filledCount = isNull ? 0 : Math.round(this.fillRatio() * BAR_COUNT);
    const activeIdx = this.pointerBarIndex();
    const isDragging = this.dragging();

    return Array.from({ length: BAR_COUNT }, (_, index) => {
      const isFilled = !isNull && index < filledCount;
      let wakeBoost = 0;

      if (activeIdx !== null) {
        const dist = Math.abs(index - activeIdx);
        if (dist <= 4) {
          const factor = 1 - dist / 4.5;
          wakeBoost = Math.round(factor * (isDragging ? 11 : 6));
        }
      }

      const baseHeight = isFilled ? 14 : 10;
      return {
        index,
        heightPx: Math.min(26, baseHeight + wakeBoost),
        color: isFilled ? 'var(--accent-color)' : 'rgba(238, 227, 225, 0.16)',
      };
    });
  });

  onPointerDown(event: PointerEvent): void {
    event.preventDefault();
    this.dragging.set(true);
    const el = event.currentTarget as HTMLElement;
    el.setPointerCapture?.(event.pointerId);
    this.emitFromPointer(event);
  }

  onPointerMove(event: PointerEvent): void {
    this.updatePointerIndex(event);
    if (this.dragging()) {
      this.emitFromPointer(event);
    }
  }

  onPointerUp(): void {
    this.dragging.set(false);
  }

  onPointerLeave(): void {
    this.dragging.set(false);
    this.pointerBarIndex.set(null);
  }

  onNativeInput(event: Event): void {
    const raw = Number((event.target as HTMLInputElement).value);
    if (Number.isFinite(raw)) {
      this.valueChange.emit(this.quantize(raw));
    }
  }

  private updatePointerIndex(event: PointerEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    this.pointerBarIndex.set(Math.round(ratio * (BAR_COUNT - 1)));
  }

  private emitFromPointer(event: PointerEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    this.pointerBarIndex.set(Math.round(ratio * (BAR_COUNT - 1)));
    const raw = this.min() + ratio * (this.max() - this.min());
    this.valueChange.emit(this.quantize(raw));
  }

  private quantize(raw: number): number {
    const step = Math.max(0.0001, this.step());
    const snapped = Math.round((raw - this.min()) / step) * step + this.min();
    const clamped = Math.max(this.min(), Math.min(this.max(), snapped));
    const places = Math.max(0, Math.min(4, this.decimalPlaces()));
    const factor = 10 ** places;
    return Math.round(clamped * factor) / factor;
  }
}
