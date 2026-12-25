import { Component, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { JOURNAL_GATEWAY } from '../../core/gateways/journal.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { VaultStoreService } from '../../core/services/vault-store.service';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  shortcut?: string;
  run: () => void | Promise<unknown>;
}

@Component({
  selector: 'app-command-palette',
  standalone: true,
  template: `
    @if (shortcuts.commandPaletteOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-[14vh] backdrop-blur-[2px]"
        (click)="shortcuts.closeCommandPalette()"
      >
        <div
          class="animate-popover w-full max-w-lg overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)]"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center gap-3 border-b-[1.5px] border-[var(--border-subtle)] px-4 py-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4 shrink-0 text-[var(--accent-color)]">
              <circle cx="11" cy="11" r="7" />
              <path stroke-linecap="round" d="M20 20l-3.5-3.5" />
            </svg>
            <input
              #searchInput
              type="text"
              [value]="query()"
              (input)="onQueryInput($any($event.target).value)"
              (keydown)="onInputKeydown($event)"
              [placeholder]="i18n.t().ui.cmdPlaceholder"
              class="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <span class="kbd-key shrink-0">ESC</span>
          </div>

          <div class="max-h-72 overflow-y-auto p-1.5">
            @if (filteredItems().length === 0) {
              <p class="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
                {{ i18n.t().ui.cmdEmpty }}
              </p>
            } @else {
              @for (item of filteredItems(); track item.id; let idx = $index) {
                <button
                  type="button"
                  (mouseenter)="activeIndex.set(idx)"
                  (click)="execute(item)"
                  [class.bg-[var(--bg-elevated)]]="idx === activeIndex()"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors"
                >
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-xs font-medium text-[var(--text-primary)]">
                      {{ item.label }}
                    </p>
                    <p class="truncate font-mono text-[10px] text-[var(--text-muted)]">
                      {{ item.group }}@if (item.hint) { · {{ item.hint }}}
                    </p>
                  </div>
                  @if (item.shortcut) {
                    <span class="kbd-key shrink-0">{{ item.shortcut }}</span>
                  }
                </button>
              }
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class CommandPaletteComponent {
  private readonly router = inject(Router);
  private readonly vaultStore = inject(VaultStoreService);
  private readonly userConfigStore = inject(UserConfigStoreService);
  private readonly journalGateway = inject(JOURNAL_GATEWAY, { optional: true });
  readonly i18n = inject(I18nService);
  readonly shortcuts = inject(KeyboardShortcutsService);

  @ViewChild('searchInput') private searchInput?: ElementRef<HTMLInputElement>;

  readonly query = signal('');
  readonly activeIndex = signal(0);
  private readonly journalHits = signal<PaletteItem[]>([]);

  constructor() {
    effect(() => {
      if (this.shortcuts.commandPaletteOpen()) {
        this.query.set('');
        this.activeIndex.set(0);
        this.journalHits.set([]);
        setTimeout(() => this.searchInput?.nativeElement.focus(), 0);
      }
    });
  }

  private readonly staticItems = computed((): PaletteItem[] => {
    const t = this.i18n.t();
    const mod = this.shortcuts.modKeyLabel;
    const items: PaletteItem[] = [];

    if (this.vaultStore.hasVault()) {
      items.push(
        {
          id: 'nav-dashboard',
          group: t.ui.cmdGroupNav,
          label: t.nav.dashboard,
          hint: t.ui.shortcutNavDashboardDesc,
          shortcut: `${mod}1`,
          run: () => this.router.navigate(['/dashboard']),
        },
        {
          id: 'nav-habits',
          group: t.ui.cmdGroupNav,
          label: t.habits.title,
          hint: t.ui.shortcutNavHabitsDesc,
          shortcut: `${mod}2`,
          run: () => this.router.navigate(['/habits']),
        },
        {
          id: 'nav-states',
          group: t.ui.cmdGroupNav,
          label: t.states.title,
          hint: t.ui.shortcutNavStatesDesc,
          shortcut: `${mod}3`,
          run: () => this.router.navigate(['/states']),
        },
        {
          id: 'nav-goals',
          group: t.ui.cmdGroupNav,
          label: t.goals.title,
          hint: t.ui.shortcutNavGoalsDesc,
          shortcut: `${mod}4`,
          run: () => this.router.navigate(['/goals']),
        },
        {
          id: 'nav-analytics',
          group: t.ui.cmdGroupNav,
          label: t.nav.analytics,
          hint: t.ui.shortcutNavAnalyticsDesc,
          shortcut: `${mod}5`,
          run: () => this.router.navigate(['/analytics']),
        },
        {
          id: 'nav-manual',
          group: t.ui.cmdGroupNav,
          label: t.ui.profileManual,
          hint: t.ui.shortcutNavManualDesc,
          shortcut: `${mod}6`,
          run: () => this.router.navigate(['/manual']),
        },
        {
          id: 'nav-settings',
          group: t.ui.cmdGroupNav,
          label: t.nav.settings,
          hint: t.ui.shortcutNavSettingsDesc,
          shortcut: `${mod},`,
          run: () => this.router.navigate(['/settings']),
        },
        {
          id: 'act-new-section',
          group: t.ui.cmdGroupActions,
          label: t.ui.cmdNewSection,
          hint: t.ui.shortcutNewSectionDesc,
          shortcut: `${mod}⇧N`,
          run: async () => {
            await this.router.navigate(['/dashboard']);
            this.shortcuts.newJournalSectionTick.update((n) => n + 1);
          },
        },
        {
          id: 'act-toggle-left',
          group: t.ui.cmdGroupActions,
          label: t.ui.cmdToggleLeft,
          hint: t.ui.shortcutToggleLeftDesc,
          shortcut: `${mod}B`,
          run: () => this.shortcuts.toggleLeftSidebar(),
        },
        {
          id: 'act-toggle-right',
          group: t.ui.cmdGroupActions,
          label: t.ui.cmdToggleRight,
          hint: t.ui.shortcutToggleRightDesc,
          shortcut: `${mod}I`,
          run: () => this.shortcuts.toggleRightInspector(),
        },
      );
    }

    items.push(
      {
        id: 'act-lang',
        group: t.ui.cmdGroupActions,
        label: t.ui.cmdToggleLang,
        run: async () => {
          const next = this.i18n.language() === 'es' ? 'en' : 'es';
          this.i18n.setLanguage(next);
          if (this.vaultStore.hasVault()) {
            await this.userConfigStore.update({ language: next });
          }
        },
      },
      {
        id: 'act-shortcuts',
        group: t.ui.cmdGroupActions,
        label: t.ui.cmdShortcuts,
        shortcut: `${mod}/`,
        run: () => this.shortcuts.toggleShortcutsModal(),
      },
    );

    return items;
  });

  readonly filteredItems = computed(() => {
    const q = this.query().trim().toLowerCase();
    const base = this.staticItems();
    const matches = q
      ? base.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q))
      : base;
    return [...matches, ...this.journalHits()];
  });

  async onQueryInput(value: string): Promise<void> {
    this.query.set(value);
    this.activeIndex.set(0);

    const trimmed = value.trim();
    if (!this.journalGateway || !this.vaultStore.hasVault() || trimmed.length < 2) {
      this.journalHits.set([]);
      return;
    }

    try {
      const hits = await this.journalGateway.search({ query: trimmed, mode: 'all' });
      this.journalHits.set(
        hits.slice(0, 5).map((hit, idx) => ({
          id: `jrn-${hit.date}-${idx}`,
          group: this.i18n.t().ui.cmdGroupJournal,
          label: hit.title || hit.date,
          hint: `${hit.date} · ${hit.time}`,
          run: () => this.router.navigate(['/dashboard']),
        })),
      );
    } catch {
      this.journalHits.set([]);
    }
  }

  onInputKeydown(event: KeyboardEvent): void {
    const list = this.filteredItems();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex.update((i) => (list.length === 0 ? 0 : (i + 1) % list.length));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex.update((i) => (list.length === 0 ? 0 : (i - 1 + list.length) % list.length));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = list[this.activeIndex()];
      if (chosen) {
        void this.execute(chosen);
      }
    }
  }

  async execute(item: PaletteItem): Promise<void> {
    this.shortcuts.closeCommandPalette();
    await item.run();
  }
}
