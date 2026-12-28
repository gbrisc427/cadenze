import { Component, computed, input } from '@angular/core';

export interface StackedBarSegment {
  label: string;
  value: number;
  color: string;
}

@Component({
  selector: 'app-stacked-bar',
  standalone: true,
  template: `
    <div class="space-y-3">
      <div class="flex h-4 w-full gap-[3px] overflow-hidden rounded-lg bg-[rgba(238,227,225,0.08)] p-[2px]">
        @if (total() === 0) {
          <div class="h-full w-full rounded-md bg-[rgba(238,227,225,0.06)]"></div>
        } @else {
          @for (seg of activeSegments(); track seg.label) {
            <div
              class="h-full rounded-md transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              [style.width.%]="(seg.value / total()) * 100"
              [style.background]="seg.color"
              [title]="seg.label + ': ' + seg.value"
            ></div>
          }
        }
      </div>

      @if (showLegend()) {
        <div class="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[11px] text-[var(--text-muted)]">
          @for (seg of segments(); track seg.label) {
            <div class="flex items-center justify-between gap-2">
              <div class="flex min-w-0 items-center gap-1.5">
                <span class="h-2.5 w-2.5 shrink-0 rounded-[3px]" [style.background]="seg.color"></span>
                <span class="truncate">{{ seg.label }}</span>
              </div>
              <span class="font-bold text-[var(--text-primary)]">{{ seg.value }}</span>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class StackedBarComponent {
  readonly segments = input<ReadonlyArray<StackedBarSegment>>([]);
  readonly showLegend = input<boolean>(true);

  readonly total = computed(() =>
    this.segments().reduce((sum, seg) => sum + Math.max(0, seg.value), 0),
  );

  readonly activeSegments = computed(() =>
    this.segments().filter((seg) => seg.value > 0),
  );
}
