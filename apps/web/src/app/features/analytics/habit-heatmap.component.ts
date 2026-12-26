import { Component, computed, inject, input, signal } from '@angular/core';
import type { AnalyticsTimeRange, HeatmapCell } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import {
  addDaysUtc,
  collectiveLevelColor,
  getDaysInMonthUtc,
  getMondayOfWeekUtc,
  type CollectiveHeatmapLevel,
} from '../habits/habits-heatmap.helper';

function formatLocalTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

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

interface CompactWeekItem {
  cell: HeatmapCell;
  shortDay: string;
  isFuture: boolean;
}

interface CompactSvgCell {
  cell: HeatmapCell;
  x: number;
  y: number;
  isFuture: boolean;
}

interface CompactSvgView {
  kind: 'week' | 'month' | 'contribution';
  weekItems: ReadonlyArray<CompactWeekItem>;
  svgCells: ReadonlyArray<CompactSvgCell>;
  monthLabels: ReadonlyArray<MonthLabel>;
  weekdayLabels: ReadonlyArray<string>;
  viewWidth: number;
  viewHeight: number;
  showNumbers: boolean;
}

const MONTHS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

@Component({
  selector: 'app-habit-heatmap',
  standalone: true,
  host: {
    '[class]': 'compact() ? "flex min-h-0 flex-1 flex-col overflow-hidden" : "block"',
  },
  template: `
    <div
      [class]="compact()
        ? 'flex min-h-0 flex-1 flex-col justify-between gap-1.5 overflow-hidden'
        : 'space-y-2.5'"
    >
      @if (compact()) {
        @let view = compactView();
        @if (view.kind === 'week') {
          <div class="flex min-h-0 flex-1 items-center justify-center gap-2 overflow-hidden">
            @for (item of view.weekItems; track item.cell.date) {
              <div
                class="flex flex-col items-center gap-1"
                [title]="item.cell.date + ' · ' + item.cell.value"
                (mouseenter)="hovered.set(item.cell)"
                (mouseleave)="hovered.set(null)"
              >
                <span
                  class="block h-7 w-7 rounded-md border-[1.5px] transition-opacity duration-150 hover:opacity-90"
                  [class.opacity-25]="item.isFuture"
                  [style.background]="cellBackground(item.cell.level)"
                  [style.border-color]="
                    item.cell.date === todayKey
                      ? '#EEE3E1'
                      : hovered()?.date === item.cell.date
                        ? 'rgba(238,227,225,0.65)'
                        : 'transparent'
                  "
                ></span>
                <span
                  class="font-mono text-[9px] leading-none"
                  [class.text-[var(--accent-color)]]="item.cell.date === todayKey"
                  [class.text-[var(--text-muted)]]="item.cell.date !== todayKey"
                >
                  {{ item.shortDay }}
                </span>
              </div>
            }
          </div>
        } @else if (view.kind === 'month') {
          <div class="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            <svg
              [attr.viewBox]="'0 0 ' + view.viewWidth + ' ' + view.viewHeight"
              preserveAspectRatio="xMidYMid meet"
              class="h-full w-full"
              role="img"
              aria-label="Monthly heatmap"
            >
              @for (d of view.weekdayLabels; track $index) {
                <text
                  [attr.x]="$index * 18 + 7"
                  y="10"
                  fill="rgba(238,227,225,0.48)"
                  font-size="8.5"
                  font-family="Source Code Pro, monospace"
                  font-weight="600"
                  text-anchor="middle"
                >
                  {{ d }}
                </text>
              }
              @for (item of view.svgCells; track item.cell.date) {
                <rect
                  [attr.x]="item.x"
                  [attr.y]="item.y"
                  width="14"
                  height="14"
                  rx="3.5"
                  [attr.fill]="cellBackground(item.cell.level)"
                  [attr.stroke]="
                    item.cell.date === todayKey
                      ? '#EEE3E1'
                      : hovered()?.date === item.cell.date
                        ? 'rgba(238,227,225,0.65)'
                        : 'none'
                  "
                  [attr.stroke-width]="item.cell.date === todayKey ? 1.6 : 1.2"
                  [class.opacity-25]="item.isFuture"
                  class="cursor-pointer transition-opacity duration-150"
                  (mouseenter)="hovered.set(item.cell)"
                  (mouseleave)="hovered.set(null)"
                >
                  <title>{{ item.cell.date }} · {{ item.cell.value }}</title>
                </rect>
                @if (view.showNumbers) {
                  <text
                    [attr.x]="item.x + 7"
                    [attr.y]="item.y + 7"
                    [attr.fill]="item.cell.level >= 3 ? 'var(--bg-primary)' : item.cell.level > 0 ? 'var(--text-primary)' : 'rgba(238,227,225,0.5)'"
                    font-size="7.5"
                    font-family="Source Code Pro, monospace"
                    font-weight="600"
                    text-anchor="middle"
                    dominant-baseline="central"
                    class="pointer-events-none"
                  >
                    {{ item.cell.date.slice(8, 10) }}
                  </text>
                }
              }
            </svg>
          </div>
        } @else {
          <div class="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            <svg
              [attr.viewBox]="'0 0 ' + view.viewWidth + ' ' + view.viewHeight"
              preserveAspectRatio="xMidYMid meet"
              class="h-full w-full"
              role="img"
              aria-label="Contribution heatmap"
            >
              @for (m of view.monthLabels; track m.x + m.label) {
                <text
                  [attr.x]="m.x"
                  y="11"
                  fill="rgba(238,227,225,0.52)"
                  font-size="9.5"
                  font-family="Source Code Pro, monospace"
                  font-weight="600"
                >
                  {{ m.label }}
                </text>
              }
              @for (item of view.svgCells; track item.cell.date) {
                <rect
                  [attr.x]="item.x"
                  [attr.y]="item.y"
                  width="11"
                  height="11"
                  rx="3"
                  [attr.fill]="cellBackground(item.cell.level)"
                  [attr.stroke]="
                    item.cell.date === todayKey
                      ? '#EEE3E1'
                      : hovered()?.date === item.cell.date
                        ? 'rgba(238,227,225,0.65)'
                        : 'none'
                  "
                  [attr.stroke-width]="item.cell.date === todayKey ? 1.8 : 1.2"
                  [class.opacity-25]="item.isFuture"
                  class="cursor-pointer transition-opacity duration-150"
                  (mouseenter)="hovered.set(item.cell)"
                  (mouseleave)="hovered.set(null)"
                >
                  <title>{{ item.cell.date }} · {{ item.cell.value }}</title>
                </rect>
              }
            </svg>
          </div>
        }
      } @else if (mode() === 'month') {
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

      @if (compact()) {
        <div class="flex min-h-5 shrink-0 items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
          <div class="flex items-center gap-1.5 font-mono">
            <span>{{ isState() ? 'Min' : '0%' }}</span>
            @for (lvl of [0, 1, 2, 3, 4]; track lvl) {
              <span
                class="h-2.5 w-2.5 rounded-[3px]"
                [style.background]="cellBackground(lvl)"
              ></span>
            }
            <span>{{ isState() ? 'Max' : '100%' }}</span>
          </div>
          @if (hovered(); as cell) {
            <span class="inline-flex shrink-0 items-center gap-1.5 rounded-md border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)]">
              {{ cell.date }} · {{ cell.value }}
            </span>
          }
        </div>
      } @else {
        <div class="flex min-h-6 shrink-0 items-center justify-between text-xs text-[var(--text-muted)]">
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
      }
    </div>
  `,
})
export class HabitHeatmapComponent {
  private readonly i18n = inject(I18nService);

  readonly cells = input<ReadonlyArray<HeatmapCell>>([]);
  readonly mode = input<'month' | 'year'>('month');
  readonly compact = input<boolean>(false);
  readonly colSpan = input<number>(2);
  readonly isState = input<boolean>(false);
  readonly timeRange = input<AnalyticsTimeRange>('30d');
  readonly showDayNumbers = input<boolean>(true);

  readonly hovered = signal<HeatmapCell | null>(null);
  readonly todayKey = formatLocalTodayKey();

  readonly compactView = computed((): CompactSvgView => {
    const weekdays = this.fullWeekdays();
    const lookup = new Map<string, HeatmapCell>();
    for (const c of this.cells()) {
      lookup.set(c.date, c);
    }
    const cellFor = (date: string): HeatmapCell =>
      lookup.get(date) ?? { date, completed: false, value: 0, level: 0 };

    const today = this.todayKey;
    const range = this.timeRange();

    if (range === '1d' || range === '7d') {
      const monday = getMondayOfWeekUtc(today);
      const weekItems: CompactWeekItem[] = Array.from({ length: 7 }, (_, i) => {
        const date = addDaysUtc(monday, i);
        return {
          cell: cellFor(date),
          shortDay: weekdays[i] ?? '',
          isFuture: date > today,
        };
      });
      return {
        kind: 'week',
        weekItems,
        svgCells: [],
        monthLabels: [],
        weekdayLabels: weekdays,
        viewWidth: 0,
        viewHeight: 0,
        showNumbers: false,
      };
    }

    if (range === '30d') {
      const year = Number(today.slice(0, 4)) || 2026;
      const month = Number(today.slice(5, 7)) || 1;
      const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
      const daysInMonth = getDaysInMonthUtc(year, month);
      const firstUtcDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
      const offset = (firstUtcDay + 6) % 7;
      const rows = Math.max(1, Math.ceil((offset + daysInMonth) / 7));

      const svgCells: CompactSvgCell[] = Array.from({ length: daysInMonth }, (_, i) => {
        const date = `${monthPrefix}-${String(i + 1).padStart(2, '0')}`;
        const slot = i + offset;
        const row = Math.floor(slot / 7);
        const col = slot % 7;
        return {
          cell: cellFor(date),
          x: col * 18,
          y: row * 18 + 16,
          isFuture: date > today,
        };
      });
      return {
        kind: 'month',
        weekItems: [],
        svgCells,
        monthLabels: [],
        weekdayLabels: weekdays,
        viewWidth: 7 * 18 - 4,
        viewHeight: rows * 18 + 14,
        showNumbers: this.showDayNumbers() && this.colSpan() >= 4,
      };
    }

    const weeks = range === '90d' ? 13 : range === '180d' ? 26 : 52;
    const endMonday = getMondayOfWeekUtc(today);
    const gridStart = addDaysUtc(endMonday, -(weeks - 1) * 7);
    const totalDays = weeks * 7;
    const names = this.i18n.language() === 'es' ? MONTHS_ES : MONTHS_EN;
    const labels: MonthLabel[] = [];
    let lastMonth = '';
    let lastCol = -10;

    const svgCells: CompactSvgCell[] = Array.from({ length: totalDays }, (_, i) => {
      const date = addDaysUtc(gridStart, i);
      const col = Math.floor(i / 7);
      const row = i % 7;
      const mm = date.slice(5, 7);
      if (mm !== lastMonth) {
        lastMonth = mm;
        if (col - lastCol >= 3) {
          const monthIdx = Math.max(0, Math.min(11, Number(mm) - 1));
          labels.push({ label: names[monthIdx]!, x: col * 14 });
          lastCol = col;
        }
      }
      return {
        cell: cellFor(date),
        x: col * 14,
        y: row * 14 + 18,
        isFuture: date > today,
      };
    });

    return {
      kind: 'contribution',
      weekItems: [],
      svgCells,
      monthLabels: labels,
      weekdayLabels: weekdays,
      viewWidth: Math.max(11, weeks * 14 - 3),
      viewHeight: 114,
      showNumbers: false,
    };
  });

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
    const clamped = Math.max(0, Math.min(4, Math.round(level))) as CollectiveHeatmapLevel;
    return collectiveLevelColor(clamped);
  }
}
