import { Component, computed, input, signal } from '@angular/core';

export interface MiniBarItem {
  label: string;
  value: number;
}

@Component({
  selector: 'app-mini-bar-chart',
  standalone: true,
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <div class="flex min-h-0 flex-1 flex-col gap-1.5">
      <div
        class="flex min-h-0 items-end gap-1.5"
        [class.flex-1]="fillHeight()"
        [style.height.px]="fillHeight() ? null : height()"
        (pointerleave)="hoveredIndex.set(null)"
      >
        @if (showAxisLabels()) {
          <div class="flex h-full shrink-0 flex-col justify-between pr-1 font-mono text-[9px] text-[var(--text-muted)]">
            <span>{{ maxValueLabel() }}</span>
            <span>{{ midValueLabel() }}</span>
            <span>0</span>
          </div>
        }

        @if (bars().length === 0) {
          @for (i of placeholders; track i) {
            <div class="h-2 flex-1 rounded-md bg-[rgba(238,227,225,0.08)]"></div>
          }
        } @else {
          @for (bar of bars(); track bar.label; let idx = $index) {
            <div
              class="flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1"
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

      <div class="flex min-h-4 shrink-0 items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
        @if (activeBar(); as bar) {
          <span class="font-semibold text-[var(--text-primary)]">{{ bar.label }} · {{ bar.value }}</span>
        } @else if (showAxisLabels() && bars().length > 0) {
          <span>{{ bars()[0]!.label }} → {{ bars()[bars().length - 1]!.label }}</span>
        } @else {
          <span>{{ bars().length || 14 }}d</span>
        }
        <span>max {{ maxValueLabel() }}</span>
      </div>
    </div>
  `,
})
export class MiniBarChartComponent {
  readonly items = input<ReadonlyArray<MiniBarItem>>([]);
  readonly height = input<number>(64);
  readonly fillHeight = input<boolean>(false);
  readonly showAxisLabels = input<boolean>(false);

  readonly hoveredIndex = signal<number | null>(null);
  readonly placeholders = Array.from({ length: 14 }, (_, i) => i);

  readonly maxValue = computed(() => Math.max(1, ...this.items().map((i) => i.value)));
  readonly maxValueLabel = computed(() => String(Math.round(this.maxValue() * 10) / 10));
  readonly midValueLabel = computed(() => String(Math.round((this.maxValue() / 2) * 10) / 10));

  readonly bars = computed(() => {
    const max = this.maxValue();
    return this.items().map((item) => ({
      ...item,
      pct: item.value <= 0 ? 8 : Math.max(14, Math.round((item.value / max) * 100)),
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
