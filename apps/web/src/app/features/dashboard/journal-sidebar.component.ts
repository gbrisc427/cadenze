import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { JournalSearchHit, JournalSearchMode } from '@cadenze/shared';
import { JOURNAL_GATEWAY } from '../../core/gateways/journal.gateway';
import { I18nService } from '../../core/i18n/i18n.service';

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

@Component({
  selector: 'app-journal-sidebar',
  standalone: true,
  imports: [FormsModule],
  host: { class: 'flex h-full shrink-0' },
  template: `
    @if (!collapsed()) {
      <aside
        class="relative flex h-full w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)]"
      >
        <!-- Header del sidebar -->
        <div class="flex h-10 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-3">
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
            [class.bg-[var(--bg-elevated)]]="activeDate() === todayDate()"
            [class.text-[var(--accent-color)]]="activeDate() === todayDate()"
            class="flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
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
                                  <button
                                    type="button"
                                    (click)="selectDate.emit(date)"
                                    [class.bg-[var(--bg-elevated)]]="activeDate() === date"
                                    [class.text-[var(--accent-color)]]="activeDate() === date"
                                    class="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 font-mono text-[11px] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                                  >
                                    <span>{{ date }}</span>
                                    @if (date === todayDate()) {
                                      <span class="h-1.5 w-1.5 rounded-full bg-[var(--accent-color)]"></span>
                                    }
                                  </button>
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
            class="absolute bottom-11 left-2 right-2 z-20 max-h-80 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl flex flex-col"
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

        <!-- Buscador ultraminimalista en la esquina izquierda inferior -->
        <form
          class="shrink-0 border-t border-[var(--border-subtle)] px-2.5 py-2"
          (ngSubmit)="runSearch()"
        >
          <div class="flex items-center gap-2 rounded-md bg-[var(--bg-primary)]/70 px-2 py-1.5 ring-1 ring-transparent transition-shadow focus-within:ring-[var(--accent-color)]/45">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]">
              <circle cx="11" cy="11" r="7" />
              <path stroke-linecap="round" d="M20 20l-3.5-3.5" />
            </svg>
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
                class="cursor-pointer text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                ×
              </button>
            }
          </div>
        </form>
      </aside>
    }
  `,
})
export class JournalSidebarComponent {
  private readonly journalGateway = inject(JOURNAL_GATEWAY);
  readonly i18n = inject(I18nService);

  readonly dates = input.required<string[]>();
  readonly activeDate = input.required<string>();
  readonly todayDate = input.required<string>();
  readonly collapsed = input<boolean>(false);

  readonly selectDate = output<string>();
  readonly toggleCollapse = output<void>();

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
