import { Component, computed, input } from '@angular/core';

/**
 * Anillo SVG circular de progreso reutilizable (unifica `goal-card` y `group-widget`).
 */
@Component({
  selector: 'app-progress-ring',
  standalone: true,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
      class="-rotate-90 shrink-0"
      aria-hidden="true"
    >
      <circle
        [attr.cx]="center()"
        [attr.cy]="center()"
        [attr.r]="radius()"
        fill="none"
        stroke="rgba(238,227,225,0.1)"
        [attr.stroke-width]="strokeWidth()"
      />
      <circle
        [attr.cx]="center()"
        [attr.cy]="center()"
        [attr.r]="radius()"
        fill="none"
        [attr.stroke]="color()"
        [attr.stroke-width]="strokeWidth()"
        stroke-linecap="round"
        [attr.stroke-dasharray]="circumference()"
        [attr.stroke-dashoffset]="dashOffset()"
        class="transition-[stroke-dashoffset] duration-300 ease-out"
      />
    </svg>
  `,
})
export class ProgressRingComponent {
  readonly progress = input(0);
  readonly size = input(40);
  readonly strokeWidth = input(3.5);
  readonly color = input('var(--accent-color)');

  readonly center = computed(() => this.size() / 2);
  readonly radius = computed(() => Math.max(1, (this.size() - this.strokeWidth()) / 2));
  readonly circumference = computed(() => 2 * Math.PI * this.radius());
  readonly dashOffset = computed(() => {
    const pct = Math.max(0, Math.min(100, this.progress()));
    return this.circumference() * (1 - pct / 100);
  });
}
