import { Component, computed, input, signal } from '@angular/core';

export interface MiniBarItem {
  label: string;
  value: number;
}

@Component({
  selector: 'app-mini-bar-chart',
  standalone: true,
  template: `
    <div class="space-y-1.5">
      <div
        class="flex items-end gap-1.5"
        [style.height.px]="height()"
        (pointerleave)="hoveredIndex.set(null)"
      >
        @if (bars().length === 0) {
          @for (i of placeholders; track i) {
            <div class="h-2 flex-1 rounded-md bg-[rgba(238,227,225,0.08)]"></div>
          }
        } @else {
          @for (bar of bars(); track bar.label; let idx = $index) {
            <div
              class="flex h-full flex-1 cursor-pointer items-end"
              (mouseenter)="hoveredIndex.set(idx)"
            >
              <div
                class="w-full rounded-md transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                [style.height.%]="bar.pct"
                [style.background-color]="barFill(bar.value, idx)"
              ></div>
            </div>
          }
        }
      </div>

      <div class="flex min-h-4 items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
        @if (activeBar(); as bar) {
          <span class="font-semibold text-[var(--text-primary)]">{{ bar.label }} · {{ bar.value }}</span>
        } @else {
          <span>14d</span>
        }
        <span>max {{ maxValue() }}</span>
      </div>
    </div>
  `,
})
export class MiniBarChartComponent {
  readonly items = input<ReadonlyArray<MiniBarItem>>([]);
  readonly height = input<number>(64);

  readonly hoveredIndex = signal<number | null>(null);
  readonly placeholders = Array.from({ length: 14 }, (_, i) => i);

  readonly maxValue = computed(() => Math.max(1, ...this.items().map((i) => i.value)));

  readonly bars = computed(() => {
    const max = this.maxValue();
    return this.items().map((item) => ({
      ...item,
      pct: item.value <= 0 ? 12 : Math.max(18, Math.round((item.value / max) * 100)),
    }));
  });

  readonly activeBar = computed(() => {
    const idx = this.hoveredIndex();
    const list = this.bars();
    return idx !== null && list[idx] ? list[idx]! : null;
  });

  barFill(value: number, idx: number): string {
    if (this.hoveredIndex() === idx) {
      return '#EEE3E1';
    }
    return value > 0 ? 'var(--accent-color)' : 'rgba(238, 227, 225, 0.1)';
  }
}
