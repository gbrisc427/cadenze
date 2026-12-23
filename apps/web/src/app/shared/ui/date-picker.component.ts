import {
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from './line-icon.component';

interface CalendarDayCell {
  date: string;
  dayNum: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  disabled: boolean;
}

const WEEKDAYS_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const WEEKDAYS_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const MONTHS_SHORT_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MONTHS_LONG_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const MONTHS_LONG_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatLocalDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addDaysUtc(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [LineIconComponent],
  host: { class: 'relative inline-block' },
  template: `
    <div
      class="flex items-center gap-1.5"
      [class.w-full]="fullWidth()"
    >
      @if (showSteppers()) {
        <button
          type="button"
          data-testid="date-picker-prev"
          [disabled]="prevDisabled()"
          (click)="stepDay(-1)"
          class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <app-line-icon name="chevron-left" [size]="14" />
        </button>
      }

      <button
        type="button"
        [attr.data-testid]="testId()"
        (click)="toggleOpen()"
        [class.w-full]="fullWidth()"
        [class.justify-between]="fullWidth()"
        [class.border-[var(--accent-color)]]="open()"
        class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 font-mono text-[11px] font-semibold text-[var(--text-primary)] outline-none transition-colors hover:border-[var(--border-strong)] focus-visible:border-[var(--accent-color)]"
      >
        <span [class.text-[var(--text-muted)]]="!value()">{{ displayLabel() }}</span>
        <app-line-icon name="calendar" [size]="13" class="shrink-0 text-[var(--text-muted)]" />
      </button>

      @if (showSteppers()) {
        <button
          type="button"
          data-testid="date-picker-next"
          [disabled]="nextDisabled()"
          (click)="stepDay(1)"
          class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <app-line-icon name="chevron-right" [size]="14" />
        </button>

        @if (value() && value() !== todayDate && !todayDisabled()) {
          <button
            type="button"
            data-testid="date-picker-today-quick"
            (click)="selectDate(todayDate)"
            class="h-8 shrink-0 cursor-pointer rounded-lg border-[1.5px] border-[var(--accent-color)]/60 bg-[var(--bg-primary)] px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-color)] transition-colors hover:bg-[var(--accent-color)] hover:text-[var(--bg-primary)]"
          >
            {{ i18n.t().habits.todayLabel }}
          </button>
        }
      }
    </div>

    @if (open()) {
      <div
        data-testid="date-picker-popover"
        class="animate-popover absolute top-full z-50 mt-2 w-[272px] rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 shadow-2xl"
        [class.right-0]="align() === 'right'"
        [class.left-0]="align() === 'left'"
      >
        @if (mode() === 'days') {
          <!-- Days mode header -->
          <div class="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="date-picker-month-toggle"
              (click)="mode.set('months')"
              class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--accent-color)]"
            >
              <span>{{ monthTitle() }} {{ viewYear() }}</span>
              <span class="text-[10px] text-[var(--text-muted)]">▾</span>
            </button>

            <div class="flex items-center gap-1">
              <button
                type="button"
                (click)="shiftMonth(-1)"
                class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
              >
                <app-line-icon name="chevron-left" [size]="13" />
              </button>
              <button
                type="button"
                (click)="shiftMonth(1)"
                class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
              >
                <app-line-icon name="chevron-right" [size]="13" />
              </button>
            </div>
          </div>

          <!-- Weekday labels -->
          <div class="mb-1.5 grid grid-cols-7 gap-1 text-center font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
            @for (wd of weekdayLabels(); track $index) {
              <span>{{ wd }}</span>
            }
          </div>

          <!-- 6x7 day grid -->
          <div class="grid grid-cols-7 gap-1">
            @for (cell of dayCells(); track cell.date) {
              <button
                type="button"
                [attr.data-date]="cell.date"
                [disabled]="cell.disabled"
                (click)="selectDate(cell.date)"
                class="flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-[11px] transition-colors"
                [class.cursor-pointer]="!cell.disabled"
                [class.cursor-not-allowed]="cell.disabled"
                [class.opacity-20]="cell.disabled"
                [class.pointer-events-none]="cell.disabled"
                [class.opacity-35]="!cell.disabled && !cell.inCurrentMonth && !cell.isSelected"
                [class.bg-[var(--accent-color)]]="cell.isSelected"
                [class.text-[var(--bg-primary)]]="cell.isSelected"
                [class.border-[var(--accent-color)]]="cell.isSelected"
                [class.font-bold]="cell.isSelected"
                [class.border-[var(--accent-color)]/60]="cell.isToday && !cell.isSelected"
                [class.text-[var(--accent-color)]]="cell.isToday && !cell.isSelected"
                [class.font-semibold]="cell.isToday && !cell.isSelected"
                [class.border-transparent]="!cell.isSelected && !cell.isToday"
                [class.text-[var(--text-primary)]]="!cell.isSelected && !cell.isToday && cell.inCurrentMonth"
                [class.text-[var(--text-muted)]]="!cell.isSelected && !cell.isToday && !cell.inCurrentMonth"
                [class.hover:bg-[var(--bg-card)]]="!cell.disabled && !cell.isSelected"
                [class.hover:border-[var(--border-strong)]]="!cell.disabled && !cell.isSelected"
              >
                {{ cell.dayNum }}
              </button>
            }
          </div>
        } @else {
          <!-- Fast months/year picker mode -->
          <div class="mb-3 flex items-center justify-between">
            <button
              type="button"
              (click)="viewYear.update((y) => y - 1)"
              class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
            >
              <app-line-icon name="chevron-left" [size]="13" />
            </button>
            <button
              type="button"
              (click)="mode.set('days')"
              class="cursor-pointer rounded-lg px-2 py-1 font-mono text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
            >
              {{ viewYear() }}
            </button>
            <button
              type="button"
              (click)="viewYear.update((y) => y + 1)"
              class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--text-primary)]"
            >
              <app-line-icon name="chevron-right" [size]="13" />
            </button>
          </div>

          <div class="grid grid-cols-3 gap-1.5">
            @for (monthName of shortMonthNames(); track $index) {
              <button
                type="button"
                [attr.data-month]="$index"
                (click)="selectMonth($index)"
                class="cursor-pointer rounded-lg border px-2 py-2 font-mono text-[11px] font-semibold transition-colors"
                [class.bg-[var(--accent-color)]]="viewMonth() === $index"
                [class.text-[var(--bg-primary)]]="viewMonth() === $index"
                [class.border-[var(--accent-color)]]="viewMonth() === $index"
                [class.bg-[var(--bg-primary)]]="viewMonth() !== $index"
                [class.text-[var(--text-primary)]]="viewMonth() !== $index"
                [class.border-[var(--border-subtle)]]="viewMonth() !== $index"
                [class.hover:border-[var(--accent-color)]]="viewMonth() !== $index"
              >
                {{ monthName }}
              </button>
            }
          </div>
        }

        <!-- Popover footer -->
        <div class="mt-3 flex items-center justify-end border-t border-[var(--border-subtle)] pt-2.5">
          <button
            type="button"
            data-testid="date-picker-today"
            [disabled]="todayDisabled()"
            (click)="selectDate(todayDate)"
            class="cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-color)] transition-colors hover:bg-[var(--bg-card)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            {{ i18n.t().habits.todayLabel }}
          </button>
        </div>
      </div>
    }
  `,
})
export class DatePickerComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  readonly i18n = inject(I18nService);

  readonly value = input<string>('');
  readonly min = input<string | null>(null);
  readonly max = input<string | null>(null);
  readonly showSteppers = input<boolean>(false);
  readonly fullWidth = input<boolean>(false);
  readonly align = input<'left' | 'right'>('right');
  readonly placeholder = input<string>('YYYY-MM-DD');
  readonly testId = input<string>('date-picker');

  readonly valueChange = output<string>();

  readonly todayDate = formatLocalDateKey(new Date());
  readonly open = signal(false);
  readonly mode = signal<'days' | 'months'>('days');
  readonly viewYear = signal(new Date().getFullYear());
  readonly viewMonth = signal(new Date().getMonth());

  readonly weekdayLabels = computed(() =>
    this.i18n.language() === 'en' ? WEEKDAYS_EN : WEEKDAYS_ES,
  );

  readonly shortMonthNames = computed(() =>
    this.i18n.language() === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_ES,
  );

  readonly monthTitle = computed(() => {
    const names = this.i18n.language() === 'en' ? MONTHS_LONG_EN : MONTHS_LONG_ES;
    return names[this.viewMonth()] ?? '';
  });

  readonly displayLabel = computed(() => {
    const val = this.value();
    if (!val || !/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      return this.placeholder();
    }
    const [y, m, d] = val.split('-');
    return this.i18n.language() === 'en' ? `${m} / ${d} / ${y}` : `${d} / ${m} / ${y}`;
  });

  readonly prevDisabled = computed(() => {
    const current = this.value() || this.todayDate;
    const minDate = this.min();
    return Boolean(minDate && addDaysUtc(current, -1) < minDate);
  });

  readonly nextDisabled = computed(() => {
    const current = this.value() || this.todayDate;
    const maxDate = this.max();
    return Boolean(maxDate && addDaysUtc(current, 1) > maxDate);
  });

  readonly todayDisabled = computed(() => this.isDateDisabled(this.todayDate));

  readonly dayCells = computed((): CalendarDayCell[] => {
    const year = this.viewYear();
    const month = this.viewMonth();
    const selected = this.value();

    const firstDay = new Date(Date.UTC(year, month, 1));
    const offset = (firstDay.getUTCDay() + 6) % 7;
    const startUtc = new Date(Date.UTC(year, month, 1 - offset));

    return Array.from({ length: 42 }, (_, i) => {
      const dt = new Date(startUtc);
      dt.setUTCDate(startUtc.getUTCDate() + i);
      const date = `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
      return {
        date,
        dayNum: dt.getUTCDate(),
        inCurrentMonth: dt.getUTCMonth() === month && dt.getUTCFullYear() === year,
        isToday: date === this.todayDate,
        isSelected: date === selected,
        disabled: this.isDateDisabled(date),
      };
    });
  });

  @HostListener('document:pointerdown', ['$event'])
  onDocumentPointerDown(event: PointerEvent): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.open.set(false);
    }
  }

  toggleOpen(): void {
    if (this.open()) {
      this.open.set(false);
      return;
    }
    const anchor = this.value() && /^\d{4}-\d{2}-\d{2}$/.test(this.value())
      ? this.value()
      : this.todayDate;
    const [y, m] = anchor.split('-').map(Number);
    this.viewYear.set(y ?? new Date().getFullYear());
    this.viewMonth.set((m ?? 1) - 1);
    this.mode.set('days');
    this.open.set(true);
  }

  shiftMonth(delta: number): void {
    const dt = new Date(Date.UTC(this.viewYear(), this.viewMonth() + delta, 1));
    this.viewYear.set(dt.getUTCFullYear());
    this.viewMonth.set(dt.getUTCMonth());
  }

  selectMonth(monthIndex: number): void {
    this.viewMonth.set(monthIndex);
    this.mode.set('days');
  }

  stepDay(delta: number): void {
    const base = this.value() || this.todayDate;
    const next = addDaysUtc(base, delta);
    if (this.isDateDisabled(next)) return;
    this.valueChange.emit(next);
  }

  selectDate(date: string): void {
    if (this.isDateDisabled(date)) return;
    this.valueChange.emit(date);
    this.open.set(false);
  }

  private isDateDisabled(date: string): boolean {
    const minDate = this.min();
    const maxDate = this.max();
    if (minDate && date < minDate) return true;
    if (maxDate && date > maxDate) return true;
    return false;
  }
}
