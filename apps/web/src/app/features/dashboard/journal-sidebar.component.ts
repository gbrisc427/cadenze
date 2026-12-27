import { Component, OnDestroy, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { JournalSearchHit, JournalSearchMode } from '@cadenze/shared';
import { JOURNAL_GATEWAY } from '../../core/gateways/journal.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';

interface MonthGroup {
  key: string; // YYYY-MM
  label: string;
  dates: string[];
}

interface YearGroup {
  year: string;
  months: MonthGroup[];
}

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const HOLD_DELETE_DURATION_MS = 1100;

@Component({
  selector: 'app-journal-sidebar',
  standalone: true,
  imports: [FormsModule, LineIconComponent],
  host: { class: 'flex h-full shrink-0' },
  template: `
    @if (!collapsed()) {
      <aside
        class="relative flex h-full w-60 shrink-0 flex-col bg-transparent"
      >
        <!-- Header del sidebar -->
        <div class="flex h-10 shrink-0 items-center justify-between px-3">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().journal.journalsLabel }}
          </span>
          <button
            type="button"
            (click)="toggleCollapse.emit()"
            [title]="i18n.t().journal.toggleSidebar"
            class="cursor-pointer rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-3.5 w-3.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6" />
            </svg>
          </button>
        </div>

        <!-- Boton rapido Hoy -->
        <div class="shrink-0 px-2 pt-2.5 pb-1">
          <button
            type="button"
            data-testid="sidebar-today-btn"
            (click)="selectDate.emit(todayDate())"
            [class.glass-nav-active]="activeDate() === todayDate()"
            [class.text-[var(--accent-color)]]="activeDate() === todayDate()"
            class="flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--glass-control-hover-bg)]"
          >
            <span class="flex items-center gap-2">
              <span
                class="h-1.5 w-1.5 rounded-full"
                [style.background-color]="activeDate() === todayDate() ? 'var(--accent-color)' : 'var(--text-muted)'"
              ></span>
              {{ i18n.t().journal.today }}
            </span>
            <span class="font-mono text-[10px] opacity-65">{{ todayDate() }}</span>
          </button>
        </div>

        <!-- Arbol Año -> Mes -> Día (solo <= hoy) -->
        <nav class="min-h-0 flex-1 overflow-y-auto px-2 py-1.5 text-xs">
          @if (groupedDates().length === 0) {
            <p class="px-2 py-3 text-[11px] text-[var(--text-muted)]">
              {{ i18n.t().journal.noPastEntries }}
            </p>
          } @else {
            <ul class="space-y-1">
              @for (yearGroup of groupedDates(); track yearGroup.year) {
                <li>
                  <button
                    type="button"
                    (click)="toggleYear(yearGroup.year)"
                    class="flex w-full cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 font-mono text-[11px] font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <span class="w-3 text-center text-[10px]">
                      {{ isYearExpanded(yearGroup.year) ? '▾' : '▸' }}
                    </span>
                    <span>{{ yearGroup.year }}</span>
                  </button>

                  @if (isYearExpanded(yearGroup.year)) {
                    <ul class="mt-0.5 space-y-0.5 pl-3">
                      @for (monthGroup of yearGroup.months; track monthGroup.key) {
                        <li>
                          <button
                            type="button"
                            (click)="toggleMonth(monthGroup.key)"
                            class="flex w-full cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                          >
                            <span class="w-3 text-center text-[10px]">
                              {{ isMonthExpanded(monthGroup.key) ? '▾' : '▸' }}
                            </span>
                            <span class="truncate">{{ monthGroup.label }}</span>
                            <span class="ml-auto font-mono text-[10px] opacity-50">
                              {{ monthGroup.dates.length }}
                            </span>
                          </button>

                          @if (isMonthExpanded(monthGroup.key)) {
                            <ul class="mt-0.5 space-y-0.5 border-l border-[var(--border-subtle)] pl-2.5 ml-2.5">
                              @for (date of monthGroup.dates; track date) {
                                <li>
                                  <div
                                    class="group/row relative flex w-full items-center overflow-hidden rounded transition-colors hover:bg-[var(--glass-control-hover-bg)]"
                                    [class.glass-nav-active]="activeDate() === date && holdingDate() !== date"
                                    [style.box-shadow]="holdingDate() === date ? 'inset 0 0 0 1px #DC2626' : null"
                                  >
                                    @if (holdingDate() === date) {
                                      <span
                                        aria-hidden="true"
                                        data-testid="journal-delete-progress"
                                        class="pointer-events-none absolute inset-y-0 left-0 bg-[#DC2626]/85"
                                        [style.width.%]="holdProgress()"
                                      ></span>
                                    }

                                    <button
                                      type="button"
                                      (click)="selectDate.emit(date)"
                                      [class.text-[var(--accent-color)]]="activeDate() === date && holdingDate() !== date"
                                      [class.text-[var(--text-primary)]]="holdingDate() === date"
                                      class="relative z-10 flex min-w-0 flex-1 cursor-pointer items-center justify-between px-2 py-1 text-left font-mono text-[11px] text-[var(--text-muted)] transition-colors group-hover/row:text-[var(--text-primary)]"
                                    >
                                      <span class="truncate">{{ date }}</span>
                                      @if (date === todayDate()) {
                                        <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-color)] group-hover/row:hidden"></span>
                                      }
                                    </button>

                                    <button
                                      type="button"
                                      data-testid="journal-delete-day-btn"
                                      [attr.aria-label]="i18n.t().journal.deleteDayHold + ' ' + date"
                                      [title]="i18n.t().journal.deleteDayHold"
                                      (click)="$event.stopPropagation()"
                                      (pointerdown)="startHoldDelete($event, date)"
                                      (pointerup)="cancelHoldDelete()"
                                      (pointerleave)="cancelHoldDelete()"
                                      (pointercancel)="cancelHoldDelete()"
                                      (keydown.space)="startHoldDelete($event, date)"
                                      (keyup.space)="cancelHoldDelete()"
                                      [class.opacity-100]="holdingDate() === date"
                                      [class.pointer-events-auto]="holdingDate() === date"
                                      [class.text-[var(--text-primary)]]="holdingDate() === date"
                                      class="pointer-events-none relative z-10 mr-1 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] opacity-0 transition-opacity duration-150 hover:text-[#EF4444] group-hover/row:pointer-events-auto group-hover/row:opacity-100"
                                    >
                                      <app-line-icon name="trash" [size]="12" />
                                    </button>
                                  </div>
                                </li>
                              }
                            </ul>
                          }
                        </li>
                      }
                    </ul>
                  }
                </li>
              }
            </ul>
          }
        </nav>

        <!-- Desplegable flotante hacia arriba de resultados de busqueda -->
        @if (searchOpen() && hasSearched()) {
          <div
            class="glass-popover animate-popover absolute bottom-14 left-3 right-3 z-20 flex max-h-80 flex-col overflow-hidden rounded-2xl"
          >
            <div class="flex items-center justify-between gap-1 border-b border-[var(--border-subtle)] px-2 py-1.5">
              <div class="flex flex-wrap gap-1">
                @for (item of modes; track item.id) {
                  <button
                    type="button"
                    (click)="setMode(item.id)"
                    [class.text-[var(--accent-color)]]="mode() === item.id"
                    [class.bg-[var(--bg-primary)]]="mode() === item.id"
                    class="cursor-pointer rounded px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {{ modeLabel(item.id) }}
                  </button>
                }
              </div>
              <button
                type="button"
                (click)="clearSearch()"
                class="cursor-pointer px-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                ×
              </button>
            </div>

            <div class="max-h-60 overflow-y-auto p-1.5">
              @if (results().length === 0) {
                <p class="px-2 py-2 text-[11px] text-[var(--text-muted)]">
                  {{ i18n.t().journal.noResults }}
                </p>
              } @else {
                <ul class="space-y-1">
                  @for (hit of results(); track hit.date + '-' + hit.sectionIndex) {
                    <li>
                      <button
                        type="button"
                        (click)="onPickSearchHit(hit.date)"
                        class="w-full cursor-pointer rounded px-2 py-1.5 text-left transition-colors hover:bg-[var(--bg-primary)]"
                      >
                        <div class="flex items-center justify-between font-mono text-[10px] text-[var(--accent-color)]">
                          <span>{{ hit.date }} · {{ hit.time }}</span>
                          <span class="opacity-65">{{ hit.matchedBy.join(',') }}</span>
                        </div>
                        <p class="truncate text-[11px] font-medium text-[var(--text-primary)]">
                          {{ hit.title }}
                        </p>
                        @if (hit.snippet) {
                          <p class="line-clamp-1 text-[10px] text-[var(--text-muted)]">
                            {{ hit.snippet }}
                          </p>
                        }
                      </button>
                    </li>
                  }
                </ul>
              }
            </div>
          </div>
        }

        <!-- Buscador moderno en la esquina izquierda inferior -->
        <form
          class="shrink-0 px-3 pb-3 pt-1"
          (ngSubmit)="runSearch()"
        >
          <div class="glass-input flex items-center gap-2 rounded-xl px-3 py-2 focus-within:border-[var(--accent-color)]">
            <app-line-icon name="search" [size]="14" class="text-[var(--text-muted)]" />
            <input
              type="text"
              [(ngModel)]="query"
              name="sidebarSearch"
              (focus)="searchOpen.set(true)"
              (keyup.escape)="clearSearch()"
              [placeholder]="i18n.t().journal.searchPlaceholder"
              class="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70 outline-none"
            />
            @if (query) {
              <button
                type="button"
                (click)="clearSearch()"
                aria-label="Clear search"
                class="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <app-line-icon name="close" [size]="12" />
              </button>
            }
          </div>
        </form>
      </aside>
    }
  `,
})
export class JournalSidebarComponent implements OnDestroy {
  private readonly journalGateway = inject(JOURNAL_GATEWAY);
  private readonly sound = inject(SoundEffectsService);
  readonly i18n = inject(I18nService);

  readonly dates = input.required<string[]>();
  readonly activeDate = input.required<string>();
  readonly todayDate = input.required<string>();
  readonly collapsed = input<boolean>(false);

  readonly selectDate = output<string>();
  readonly deleteDate = output<string>();
  readonly toggleCollapse = output<void>();

  readonly holdingDate = signal<string | null>(null);
  readonly holdProgress = signal<number>(0);
  private holdRafId: number | null = null;
  private holdStartTime = 0;

  ngOnDestroy(): void {
    this.cancelHoldDelete();
  }

  startHoldDelete(event: Event, date: string): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.holdingDate() === date) {
      return;
    }

    this.cancelHoldDelete();
    this.holdingDate.set(date);
    this.holdProgress.set(0);
    this.holdStartTime = performance.now();

    const step = (now: number): void => {
      if (this.holdingDate() !== date) return;
      const elapsed = now - this.holdStartTime;
      const pct = Math.min(100, (elapsed / HOLD_DELETE_DURATION_MS) * 100);
      this.holdProgress.set(pct);

      if (pct >= 100) {
        this.cancelHoldDelete();
        this.sound.play('entity.delete');
        this.deleteDate.emit(date);
        return;
      }

      this.holdRafId = requestAnimationFrame(step);
    };

    this.holdRafId = requestAnimationFrame(step);
  }

  cancelHoldDelete(): void {
    if (this.holdRafId !== null) {
      cancelAnimationFrame(this.holdRafId);
      this.holdRafId = null;
    }
    this.holdingDate.set(null);
    this.holdProgress.set(0);
  }

  private readonly collapsedYears = signal<Set<string>>(new Set());
  private readonly collapsedMonths = signal<Set<string>>(new Set());

  readonly modes: ReadonlyArray<{ id: JournalSearchMode }> = [
    { id: 'all' },
    { id: 'heading' },
    { id: 'tag' },
    { id: 'text' },
  ];
  readonly mode = signal<JournalSearchMode>('all');
  readonly results = signal<JournalSearchHit[]>([]);
  readonly hasSearched = signal(false);
  readonly searchOpen = signal(false);
  query = '';

  readonly groupedDates = computed<YearGroup[]>(() => {
    const today = this.todayDate();
    const lang = this.i18n.language();
    const monthNames = lang === 'en' ? MONTH_NAMES_EN : MONTH_NAMES_ES;

    // Garantizar que nunca aparezcan fechas futuras en la navegacion lateral
    const allowedDates = this.dates()
      .filter((date) => date <= today)
      .sort((a, b) => b.localeCompare(a));

    const yearMap = new Map<string, Map<string, string[]>>();
    for (const date of allowedDates) {
      const year = date.slice(0, 4);
      const monthKey = date.slice(0, 7);
      let months = yearMap.get(year);
      if (!months) {
        months = new Map<string, string[]>();
        yearMap.set(year, months);
      }
      const list = months.get(monthKey) ?? [];
      list.push(date);
      months.set(monthKey, list);
    }

    const groups: YearGroup[] = [];
    for (const [year, months] of yearMap.entries()) {
      const monthGroups: MonthGroup[] = [];
      for (const [key, dateList] of months.entries()) {
        const monthIndex = Number(key.slice(5, 7)) - 1;
        const name = monthNames[monthIndex] ?? key.slice(5, 7);
        monthGroups.push({
          key,
          label: `${key.slice(5, 7)} — ${name}`,
          dates: dateList,
        });
      }
      groups.push({ year, months: monthGroups });
    }

    return groups;
  });

  isYearExpanded(year: string): boolean {
    return !this.collapsedYears().has(year);
  }

  toggleYear(year: string): void {
    const next = new Set(this.collapsedYears());
    if (next.has(year)) next.delete(year);
    else next.add(year);
    this.collapsedYears.set(next);
  }

  isMonthExpanded(monthKey: string): boolean {
    return !this.collapsedMonths().has(monthKey);
  }

  toggleMonth(monthKey: string): void {
    const next = new Set(this.collapsedMonths());
    if (next.has(monthKey)) next.delete(monthKey);
    else next.add(monthKey);
    this.collapsedMonths.set(next);
  }

  modeLabel(mode: JournalSearchMode): string {
    const j = this.i18n.t().journal;
    if (mode === 'heading') return j.modeHeading;
    if (mode === 'tag') return j.modeTag;
    if (mode === 'text') return j.modeText;
    return j.modeAll;
  }

  async setMode(nextMode: JournalSearchMode): Promise<void> {
    this.mode.set(nextMode);
    if (this.query.trim()) {
      await this.runSearch();
    }
  }

  async runSearch(): Promise<void> {
    const trimmed = this.query.trim();
    if (!trimmed) {
      this.results.set([]);
      this.hasSearched.set(false);
      return;
    }

    const hits = await this.journalGateway.search({
      query: trimmed,
      mode: this.mode(),
    });
    this.results.set(hits);
    this.hasSearched.set(true);
    this.searchOpen.set(true);
  }

  onPickSearchHit(date: string): void {
    if (date <= this.todayDate()) {
      this.selectDate.emit(date);
    }
    this.searchOpen.set(false);
  }

  clearSearch(): void {
    this.query = '';
    this.results.set([]);
    this.hasSearched.set(false);
    this.searchOpen.set(false);
  }
}
