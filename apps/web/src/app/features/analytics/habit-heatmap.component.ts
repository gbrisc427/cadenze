import { Component, computed, inject, input, signal } from '@angular/core';
import type { HeatmapCell } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';

interface PositionedCell {
  cell: HeatmapCell;
  x: number;
  y: number;
  week: number;
}

interface MonthLabel {
  label: string;
  x: number;
}

const MONTHS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

@Component({
  selector: 'app-habit-heatmap',
  standalone: true,
  template: `
    <div class="space-y-3">
      @if (mode() === 'month') {
        <div class="grid grid-cols-7 gap-2 text-center font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
          @for (d of fullWeekdays(); track $index) {
            <span>{{ d }}</span>
          }
        </div>
        <div class="grid grid-cols-7 gap-2">
          @for (blank of monthOffsetBlanks(); track blank) {
            <div></div>
          }
          @for (cell of cells(); track cell.date) {
            <div
              (mouseenter)="hovered.set(cell)"
              (mouseleave)="hovered.set(null)"
              class="flex h-11 flex-col items-center justify-center rounded-xl border-[1.5px] font-mono text-xs font-semibold transition-transform duration-[160ms] hover:scale-[1.04]"
              [style.background]="cellBackground(cell.level)"
              [class.border-[var(--accent-color)]]="cell.date === todayKey"
              [class.border-transparent]="cell.date !== todayKey"
              [class.text-[var(--bg-primary)]]="cell.level >= 3"
              [class.text-[var(--text-primary)]]="cell.level < 3 && cell.level > 0"
              [class.text-[var(--text-muted)]]="cell.level === 0"
            >
              <span>{{ cell.date.slice(8, 10) }}</span>
              @if (cell.value > 0 && cell.value !== 1) {
                <span class="text-[9px] opacity-80">{{ cell.value }}</span>
              }
            </div>
          }
        </div>
      } @else {
        <!-- Componentry chunky contribution calendar — strictly solid brand palette -->
        <div class="overflow-x-auto pb-1">
          <svg
            [attr.viewBox]="'0 0 ' + annualWidth() + ' 136'"
            class="h-auto w-full min-w-[660px]"
            role="img"
            aria-label="Annual habit heatmap"
          >
            @for (m of monthLabels(); track m.label) {
              <text
                [attr.x]="m.x"
                y="13"
                fill="rgba(238,227,225,0.52)"
                font-size="10"
                font-family="Source Code Pro, monospace"
                font-weight="600"
              >
                {{ m.label }}
              </text>
            }

            <text x="3" y="34" fill="rgba(238,227,225,0.42)" font-size="9.5" font-family="Source Code Pro, monospace">
              {{ weekdayLabels()[0] }}
            </text>
            <text x="3" y="64" fill="rgba(238,227,225,0.42)" font-size="9.5" font-family="Source Code Pro, monospace">
              {{ weekdayLabels()[1] }}
            </text>
            <text x="3" y="94" fill="rgba(238,227,225,0.42)" font-size="9.5" font-family="Source Code Pro, monospace">
              {{ weekdayLabels()[2] }}
            </text>

            @for (item of annualPositioned(); track item.cell.date) {
              <rect
                [attr.x]="item.x"
                [attr.y]="item.y"
                width="12"
                height="12"
                rx="3.5"
                [attr.fill]="cellBackground(item.cell.level)"
                [attr.stroke]="hovered()?.date === item.cell.date ? '#EEE3E1' : 'none'"
                [attr.stroke-width]="hovered()?.date === item.cell.date ? 1.8 : 0"
                class="cursor-pointer"
                (mouseenter)="hovered.set(item.cell)"
                (mouseleave)="hovered.set(null)"
              >
                <title>{{ item.cell.date }} · {{ item.cell.value }}</title>
              </rect>
            }
          </svg>
        </div>
      }

      <div class="flex min-h-6 items-center justify-between text-xs text-[var(--text-muted)]">
        <span class="font-mono">
          @if (hovered(); as cell) {
            <span class="inline-flex items-center gap-2 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
              {{ cell.date }} · {{ cell.value }}
            </span>
          }
        </span>
        <div class="flex items-center gap-1.5">
          @for (lvl of [0, 1, 2, 3, 4]; track lvl) {
            <span
              class="h-3 w-3 rounded-[3.5px]"
              [style.background]="cellBackground(lvl)"
            ></span>
          }
        </div>
      </div>
    </div>
  `,
})
export class HabitHeatmapComponent {
  private readonly i18n = inject(I18nService);

  readonly cells = input<ReadonlyArray<HeatmapCell>>([]);
  readonly mode = input<'month' | 'year'>('month');

  readonly hovered = signal<HeatmapCell | null>(null);
  readonly todayKey = new Date().toISOString().slice(0, 10);

  readonly weekdayLabels = computed(() =>
    this.i18n.language() === 'es' ? ['L', 'X', 'V'] : ['M', 'W', 'F'],
  );

  readonly fullWeekdays = computed(() =>
    this.i18n.language() === 'es'
      ? ['L', 'M', 'X', 'J', 'V', 'S', 'D']
      : ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  );

  readonly monthOffsetBlanks = computed(() => {
    const list = this.cells();
    if (list.length === 0) return [];
    const first = list[0]!.date;
    const [y, m, d] = first.split('-').map(Number);
    const utcDay = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1)).getUTCDay();
    const offset = (utcDay + 6) % 7;
    return Array.from({ length: offset }, (_, i) => i);
  });

  readonly annualPositioned = computed((): PositionedCell[] => {
    const list = this.cells();
    if (list.length === 0) return [];

    const first = list[0]!.date;
    const [y, m, d] = first.split('-').map(Number);
    const startUtcDay = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1)).getUTCDay();
    const offset = (startUtcDay + 6) % 7;

    return list.map((cell, idx) => {
      const slot = idx + offset;
      const week = Math.floor(slot / 7);
      const row = slot % 7;
      return {
        cell,
        x: week * 15 + 24,
        y: row * 15 + 22,
        week,
      };
    });
  });

  readonly monthLabels = computed((): MonthLabel[] => {
    const names = this.i18n.language() === 'es' ? MONTHS_ES : MONTHS_EN;
    const labels: MonthLabel[] = [];
    let lastMonth = '';

    for (const item of this.annualPositioned()) {
      const mm = item.cell.date.slice(5, 7);
      if (mm !== lastMonth) {
        lastMonth = mm;
        const idx = Math.max(0, Math.min(11, Number(mm) - 1));
        labels.push({ label: names[idx]!, x: item.x });
      }
    }
    return labels;
  });

  readonly annualWidth = computed(() => {
    const items = this.annualPositioned();
    if (items.length === 0) return 820;
    const maxX = items[items.length - 1]!.x;
    return Math.max(820, maxX + 20);
  });

  cellBackground(level: number): string {
    switch (level) {
      case 0:
        return 'rgba(238, 227, 225, 0.06)';
      case 1:
        return 'var(--surface-aux)';
      case 2:
        return 'color-mix(in srgb, var(--accent-color) 55%, var(--surface-aux))';
      case 3:
        return 'var(--accent-color)';
      default:
        return '#EEE3E1';
    }
  }
}
