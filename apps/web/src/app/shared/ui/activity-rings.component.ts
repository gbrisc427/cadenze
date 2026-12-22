import { Component, computed, input, signal } from '@angular/core';

export interface ActivityRingItem {
  label: string;
  valueText: string;
  percent: number;
  color: string;
}

interface ComputedRing {
  label: string;
  valueText: string;
  percent: number;
  color: string;
  radius: number;
  circumference: number;
  dashOffset: number;
}

@Component({
  selector: 'app-activity-rings',
  standalone: true,
  template: `
    <div class="flex items-center" [class.gap-3]="compact()" [class.gap-5]="!compact()">
      <div class="relative shrink-0" [style.width.px]="size()" [style.height.px]="size()">
        <svg
          [attr.width]="size()"
          [attr.height]="size()"
          [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
          class="block -rotate-90"
          role="img"
          aria-label="Activity progress rings"
        >
          @for (ring of computedRings(); track ring.label; let idx = $index) {
            <circle
              [attr.cx]="center()"
              [attr.cy]="center()"
              [attr.r]="ring.radius"
              fill="none"
              stroke="rgba(238, 227, 225, 0.1)"
              [attr.stroke-width]="strokeWidth()"
            />
            <circle
              [attr.cx]="center()"
              [attr.cy]="center()"
              [attr.r]="ring.radius"
              fill="none"
              [attr.stroke]="ring.color"
              [attr.stroke-width]="strokeWidth()"
              stroke-linecap="round"
              [attr.stroke-dasharray]="ring.circumference"
              [attr.stroke-dashoffset]="ring.dashOffset"
              [attr.opacity]="ringOpacity(idx)"
              class="cursor-pointer transition-[stroke-dashoffset,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              (mouseenter)="hoveredIndex.set(idx)"
              (mouseleave)="hoveredIndex.set(null)"
            />
          }
        </svg>

        @if (!compact()) {
          <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span class="font-mono text-sm font-bold" [style.color]="centerColor()">
              {{ centerPercent() }}%
            </span>
          </div>
        }
      </div>

      @if (compact()) {
        <div class="grid min-w-0 flex-1 grid-cols-3 gap-2">
          @for (ring of computedRings(); track ring.label; let idx = $index) {
            <div
              class="min-w-0 cursor-default transition-opacity duration-[220ms]"
              [class.opacity-30]="hoveredIndex() !== null && hoveredIndex() !== idx"
              (mouseenter)="hoveredIndex.set(idx)"
              (mouseleave)="hoveredIndex.set(null)"
            >
              <div class="flex items-center gap-1.5">
                <span class="h-2 w-2 shrink-0 rounded-full" [style.background]="ring.color"></span>
                <span class="truncate text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {{ ring.label }}
                </span>
              </div>
              <p class="mt-0.5 truncate font-mono text-xs font-bold text-[var(--text-primary)]">
                {{ ring.valueText }}
              </p>
            </div>
          }
        </div>
      } @else {
        <div class="min-w-0 flex-1 space-y-2.5">
          @for (ring of computedRings(); track ring.label; let idx = $index) {
            <div
              class="flex cursor-default items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-all duration-[220ms]"
              [class.bg-[var(--bg-elevated)]]="hoveredIndex() === idx"
              [class.opacity-30]="hoveredIndex() !== null && hoveredIndex() !== idx"
              (mouseenter)="hoveredIndex.set(idx)"
              (mouseleave)="hoveredIndex.set(null)"
            >
              <div class="flex min-w-0 items-center gap-2.5">
                <span class="h-2.5 w-2.5 shrink-0 rounded-full" [style.background]="ring.color"></span>
                <span class="truncate text-xs font-medium text-[var(--text-muted)]">{{ ring.label }}</span>
              </div>
              <span class="shrink-0 font-mono text-sm font-bold text-[var(--text-primary)]">
                {{ ring.valueText }}
              </span>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class ActivityRingsComponent {
  readonly rings = input<ReadonlyArray<ActivityRingItem>>([]);
  readonly size = input<number>(108);
  readonly compact = input<boolean>(false);

  readonly hoveredIndex = signal<number | null>(null);

  readonly center = computed(() => this.size() / 2);
  readonly strokeWidth = computed(() => (this.compact() ? 5.5 : 11));

  readonly computedRings = computed((): ComputedRing[] => {
    const list = this.rings();
    const sw = this.strokeWidth();
    const gap = this.compact() ? 2.5 : 3.5;
    const outerRadius = this.center() - sw / 2 - 1;

    return list.map((item, idx) => {
      const radius = Math.max(4, outerRadius - idx * (sw + gap));
      const circumference = 2 * Math.PI * radius;
      const clamped = Math.max(0, Math.min(100, item.percent));
      const dashOffset = circumference * (1 - clamped / 100);
      return {
        ...item,
        percent: clamped,
        radius,
        circumference,
        dashOffset,
      };
    });
  });

  readonly centerPercent = computed(() => {
    const list = this.computedRings();
    if (list.length === 0) return 0;
    const h = this.hoveredIndex();
    if (h !== null && list[h]) {
      return Math.round(list[h]!.percent);
    }
    return Math.round(list.reduce((sum, r) => sum + r.percent, 0) / list.length);
  });

  readonly centerColor = computed(() => {
    const h = this.hoveredIndex();
    const list = this.computedRings();
    if (h !== null && list[h]) {
      return list[h]!.color;
    }
    return 'var(--text-primary)';
  });

  ringOpacity(idx: number): number {
    const h = this.hoveredIndex();
    return h === null || h === idx ? 1 : 0.25;
  }
}
