import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { JOURNAL_GATEWAY } from '../../core/gateways/journal.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { HabitPanelComponent } from '../habits/habit-panel.component';
import { StatePanelComponent } from '../states/state-panel.component';
import { JournalEditorComponent } from './journal-editor.component';
import { JournalSidebarComponent } from './journal-sidebar.component';

type InspectorTab = 'habits' | 'states';

function formatTodayDateKey(date: Date = new Date()): string {
  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    JournalSidebarComponent,
    JournalEditorComponent,
    HabitPanelComponent,
    StatePanelComponent,
  ],
  template: `
    <div class="flex h-full w-full overflow-hidden">
      <app-journal-sidebar
        [dates]="dates()"
        [activeDate]="activeDate()"
        [todayDate]="todayDate"
        [collapsed]="sidebarCollapsed()"
        (selectDate)="onSelectDate($event)"
        (toggleCollapse)="sidebarCollapsed.set(!sidebarCollapsed())"
      />

      <app-journal-editor
        #editor
        [date]="activeDate()"
        [todayDate]="todayDate"
        [sidebarCollapsed]="sidebarCollapsed()"
        [rightPanelCollapsed]="inspectorCollapsed()"
        (datesChanged)="refreshDates()"
        (toggleSidebar)="sidebarCollapsed.set(!sidebarCollapsed())"
        (toggleRightPanel)="inspectorCollapsed.set(!inspectorCollapsed())"
      />

      @if (!inspectorCollapsed()) {
        <aside
          class="flex h-full w-72 shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)]"
        >
          <div class="flex h-10 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-2">
            <div class="flex items-center gap-1">
              <button
                type="button"
                (click)="activeTab.set('habits')"
                [class.text-[var(--accent-color)]]="activeTab() === 'habits'"
                [class.bg-[var(--bg-elevated)]]="activeTab() === 'habits'"
                class="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              >
                {{ i18n.t().habits.title }}
              </button>
              <button
                type="button"
                (click)="activeTab.set('states')"
                [class.text-[var(--accent-color)]]="activeTab() === 'states'"
                [class.bg-[var(--bg-elevated)]]="activeTab() === 'states'"
                class="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              >
                {{ i18n.t().states.title }}
              </button>
            </div>

            <button
              type="button"
              (click)="inspectorCollapsed.set(true)"
              [title]="i18n.t().habits.togglePanel"
              class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-3.5 w-3.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>

          @if (activeTab() === 'habits') {
            <app-habit-panel
              [date]="activeDate()"
              [todayDate]="todayDate"
              [embedded]="true"
              (catalogChanged)="onCatalogChanged()"
            />
          } @else {
            <app-state-panel
              [date]="activeDate()"
              [todayDate]="todayDate"
              (catalogChanged)="onCatalogChanged()"
            />
          }
        </aside>
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly journalGateway = inject(JOURNAL_GATEWAY);
  readonly i18n = inject(I18nService);

  @ViewChild('editor') private editor?: JournalEditorComponent;

  readonly todayDate = formatTodayDateKey();
  readonly activeDate = signal<string>(this.todayDate);
  readonly dates = signal<string[]>([]);
  readonly sidebarCollapsed = signal(false);
  readonly inspectorCollapsed = signal(false);
  readonly activeTab = signal<InspectorTab>('habits');

  async ngOnInit(): Promise<void> {
    await this.refreshDates();
  }

  async refreshDates(): Promise<void> {
    const allDates = await this.journalGateway.listDates();
    this.dates.set(allDates.filter((date) => date <= this.todayDate));
  }

  onSelectDate(date: string): void {
    if (date <= this.todayDate) {
      this.activeDate.set(date);
    }
  }

  onCatalogChanged(): void {
    void this.editor?.refreshReferenceables();
  }
}
