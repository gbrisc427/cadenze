import { Component, computed, input, signal } from '@angular/core';
import type { StateAnalyticsPoint } from '@cadenze/shared';

interface ChartPoint {
  date: string;
  value: number | null;
  x: number;
  y: number;
}

interface ChartSegment {
  line: string;
  area: string;
}

function buildSmoothCurve(pts: ReadonlyArray<ChartPoint>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;

  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

@Component({
  selector: 'app-state-evolution-chart',
  standalone: true,
  template: `
    <div class="relative">
      <div class="relative overflow-x-auto">
        <svg
          viewBox="0 0 720 250"
          class="h-auto w-full min-w-[400px] cursor-crosshair select-none"
          (pointermove)="onSvgPointerMove($event)"
          (pointerleave)="hovered.set(null)"
          role="img"
          aria-label="State evolution area chart"
        >
          <!-- Grilla horizontal sutil -->
          @for (tick of yTicks(); track tick.label) {
            <line
              x1="44"
              [attr.y1]="tick.y"
              x2="700"
              [attr.y2]="tick.y"
              stroke="rgba(238,227,225,0.08)"
              stroke-width="1"
            />
            <text
              x="36"
              [attr.y]="tick.y + 4"
              text-anchor="end"
              fill="rgba(238,227,225,0.52)"
              font-size="11"
              font-family="Source Code Pro, monospace"
              font-weight="600"
            >
              {{ tick.label }}
            </text>
          }

          <!-- Linea horizontal de media (solid brand pill) -->
          @if (avgY(); as ay) {
            <line
              x1="44"
              [attr.y1]="ay"
              x2="646"
              [attr.y2]="ay"
              stroke="rgba(238,227,225,0.4)"
              stroke-width="1.5"
              stroke-dasharray="5 5"
            />
            <rect
              x="650"
              [attr.y]="ay - 10"
              width="50"
              height="20"
              rx="6"
              fill="var(--surface-aux)"
            />
            <text
              x="675"
              [attr.y]="ay + 4"
              text-anchor="middle"
              fill="#EEE3E1"
              font-size="10"
              font-family="Source Code Pro, monospace"
              font-weight="700"
            >
              {{ average() }}
            </text>
          }

          <!-- Area solida plana (cero degradado) + trazo grueso 3.2px (corte estricto en null) -->
          @for (seg of pathSegments(); track $index) {
            <path [attr.d]="seg.area" fill="var(--accent-color)" fill-opacity="0.12" />
            <path
              [attr.d]="seg.line"
              fill="none"
              stroke="var(--accent-color)"
              stroke-width="3.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          }

          <!-- Scrub crosshair -->
          @if (hovered(); as active) {
            <line
              [attr.x1]="active.x"
              y1="14"
              [attr.x2]="active.x"
              y2="210"
              stroke="rgba(238,227,225,0.38)"
              stroke-width="1.5"
            />
          }

          <!-- Puntos solidos (incluyendo 0) y huecos para null -->
          @for (pt of chartPoints(); track pt.date) {
            @if (pt.value !== null) {
              <circle
                [attr.cx]="pt.x"
                [attr.cy]="pt.y"
                [attr.r]="hovered()?.date === pt.date ? 7 : 5"
                [attr.fill]="hovered()?.date === pt.date ? '#EEE3E1' : 'var(--accent-color)'"
                stroke="var(--bg-card)"
                stroke-width="2.2"
              />
            } @else {
              <circle
                [attr.cx]="pt.x"
                cy="218"
                [attr.r]="hovered()?.date === pt.date ? 5 : 3.5"
                fill="none"
                stroke="rgba(238,227,225,0.45)"
                stroke-width="1.5"
                stroke-dasharray="2 2"
              />
            }
          }

          @for (label of xLabels(); track label.date) {
            <text
              [attr.x]="label.x"
              y="241"
              text-anchor="middle"
              fill="rgba(238,227,225,0.52)"
              font-size="10.5"
              font-family="Source Code Pro, monospace"
            >
              {{ label.date.slice(5) }}
            </text>
          }
        </svg>

        @if (hovered(); as pt) {
          <div
            class="pointer-events-none absolute top-2 z-10 min-w-[116px] -translate-x-1/2 rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5"
            [style.left.%]="tooltipLeftPct(pt.x)"
          >
            <p class="font-mono text-[10px] text-[var(--text-muted)]">{{ pt.date }}</p>
            <div class="mt-0.5 flex items-baseline justify-between gap-2 font-mono">
              <span class="text-sm font-bold text-[var(--text-primary)]">
                {{ pt.value === null ? 'null' : pt.value }}{{ pt.value !== null && unit() ? ' ' + unit() : '' }}
              </span>
              @if (pt.value !== null && deltaFromAvg(pt.value); as delta) {
                <span
                  class="text-[10px] font-semibold"
                  [class.text-[var(--accent-color)]]="delta.startsWith('+')"
                  [class.text-[var(--text-muted)]]="!delta.startsWith('+')"
                >
                  {{ delta }}
                </span>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class StateEvolutionChartComponent {
  readonly points = input<ReadonlyArray<StateAnalyticsPoint>>([]);
  readonly minScale = input<number>(0);
  readonly maxScale = input<number>(10);
  readonly unit = input<string>('');
  readonly average = input<number | null>(null);

  readonly hovered = signal<ChartPoint | null>(null);

  private readonly padLeft = 48;
  private readonly padRight = 24;
  private readonly padTop = 18;
  private readonly padBottom = 40;
  private readonly svgW = 720;
  private readonly svgH = 250;

  readonly yTicks = computed(() => {
    const min = this.minScale();
    const max = this.maxScale();
    const mid = Math.round(((min + max) / 2) * 10) / 10;
    const plotH = this.svgH - this.padTop - this.padBottom;
    return [
      { label: String(max), y: this.padTop },
      { label: String(mid), y: this.padTop + plotH / 2 },
      { label: String(min), y: this.padTop + plotH },
    ];
  });

  readonly avgY = computed(() => {
    const avg = this.average();
    if (avg === null) return null;
    const min = this.minScale();
    const range = Math.max(0.0001, this.maxScale() - min);
    const plotH = this.svgH - this.padTop - this.padBottom;
    const clamped = Math.max(min, Math.min(this.maxScale(), avg));
    return this.padTop + plotH - ((clamped - min) / range) * plotH;
  });

  readonly chartPoints = computed((): ChartPoint[] => {
    const list = this.points();
    if (list.length === 0) return [];

    const plotW = this.svgW - this.padLeft - this.padRight;
    const plotH = this.svgH - this.padTop - this.padBottom;
    const min = this.minScale();
    const range = Math.max(0.0001, this.maxScale() - min);

    return list.map((pt, idx) => {
      const x =
        list.length === 1
          ? this.padLeft + plotW / 2
          : this.padLeft + (idx / (list.length - 1)) * plotW;
      const clamped = pt.value === null ? min : Math.max(min, Math.min(this.maxScale(), pt.value));
      const y = this.padTop + plotH - ((clamped - min) / range) * plotH;
      return { date: pt.date, value: pt.value, x, y };
    });
  });

  readonly pathSegments = computed((): ChartSegment[] => {
    const pts = this.chartPoints();
    const baselineY = this.svgH - this.padBottom;
    const segments: ChartSegment[] = [];
    let current: ChartPoint[] = [];

    const flush = (): void => {
      if (current.length >= 2) {
        const line = buildSmoothCurve(current);
        const first = current[0]!;
        const last = current[current.length - 1]!;
        const area = `${line} L ${last.x.toFixed(1)} ${baselineY} L ${first.x.toFixed(1)} ${baselineY} Z`;
        segments.push({ line, area });
      }
      current = [];
    };

    for (const pt of pts) {
      if (pt.value === null) {
        flush();
      } else {
        current.push(pt);
      }
    }
    flush();

    return segments;
  });

  readonly xLabels = computed(() => {
    const pts = this.chartPoints();
    if (pts.length <= 6) return pts;
    const step = Math.ceil((pts.length - 1) / 5);
    return pts.filter((_, idx) => idx % step === 0 || idx === pts.length - 1);
  });

  onSvgPointerMove(event: PointerEvent): void {
    const pts = this.chartPoints();
    if (pts.length === 0) return;
    const svg = event.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;

    const svgX = ((event.clientX - rect.left) / rect.width) * this.svgW;
    let nearest = pts[0]!;
    let minDist = Infinity;
    for (const pt of pts) {
      const dist = Math.abs(pt.x - svgX);
      if (dist < minDist) {
        minDist = dist;
        nearest = pt;
      }
    }
    this.hovered.set(nearest);
  }

  tooltipLeftPct(x: number): number {
    const raw = (x / this.svgW) * 100;
    return Math.max(12, Math.min(88, raw));
  }

  deltaFromAvg(value: number): string | null {
    const avg = this.average();
    if (avg === null) return null;
    const diff = Math.round((value - avg) * 10) / 10;
    if (diff === 0) return '±0';
    return diff > 0 ? `+${diff}` : `−${Math.abs(diff)}`;
  }
}
