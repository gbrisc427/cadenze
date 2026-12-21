import { Component, OnInit, inject, signal } from '@angular/core';
import { JOURNAL_GATEWAY } from '../../core/gateways/journal.gateway';
import { JournalEditorComponent } from './journal-editor.component';
import { JournalSidebarComponent } from './journal-sidebar.component';

function formatTodayDateKey(date: Date = new Date()): string {
  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [JournalSidebarComponent, JournalEditorComponent],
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
        [date]="activeDate()"
        [todayDate]="todayDate"
        [sidebarCollapsed]="sidebarCollapsed()"
        (datesChanged)="refreshDates()"
        (toggleSidebar)="sidebarCollapsed.set(!sidebarCollapsed())"
      />
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly journalGateway = inject(JOURNAL_GATEWAY);

  readonly todayDate = formatTodayDateKey();
  readonly activeDate = signal<string>(this.todayDate);
  readonly dates = signal<string[]>([]);
  readonly sidebarCollapsed = signal(false);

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
}
