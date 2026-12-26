import { Component, HostListener, OnInit, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { GOAL_GATEWAY } from '../../core/gateways/goal.gateway';
import { HABIT_GATEWAY } from '../../core/gateways/habit.gateway';
import { JOURNAL_GATEWAY } from '../../core/gateways/journal.gateway';
import { STATE_GATEWAY } from '../../core/gateways/state.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { ActivityRingsComponent, type ActivityRingItem } from '../../shared/ui/activity-rings.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { GoalPanelComponent } from '../goals/goal-panel.component';
import { HabitPanelComponent } from '../habits/habit-panel.component';
import { StatePanelComponent } from '../states/state-panel.component';
import { JournalEditorComponent } from './journal-editor.component';
import { JournalSidebarComponent } from './journal-sidebar.component';

type InspectorTab = 'habits' | 'states' | 'goals';

const MIN_INSPECTOR_WIDTH = 312;
const MAX_INSPECTOR_WIDTH = 624;
const INSPECTOR_WIDTH_STORAGE_KEY = 'cadenze:inspector-width';

function clampInspectorWidth(width: number): number {
  return Math.max(MIN_INSPECTOR_WIDTH, Math.min(MAX_INSPECTOR_WIDTH, Math.round(width)));
}

function loadInitialInspectorWidth(): number {
  if (typeof localStorage === 'undefined') {
    return MIN_INSPECTOR_WIDTH;
  }
  const raw = Number(localStorage.getItem(INSPECTOR_WIDTH_STORAGE_KEY));
  return Number.isFinite(raw) && raw > 0 ? clampInspectorWidth(raw) : MIN_INSPECTOR_WIDTH;
}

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
    GoalPanelComponent,
    ActivityRingsComponent,
    SegmentedTabsComponent,
  ],
  template: `
    <div class="flex h-full w-full overflow-hidden bg-transparent">
      <app-journal-sidebar
        [dates]="dates()"
        [activeDate]="activeDate()"
        [todayDate]="todayDate"
        [collapsed]="sidebarCollapsed()"
        (selectDate)="onSelectDate($event)"
        (deleteDate)="onDeleteDate($event)"
        (toggleCollapse)="shortcuts.toggleLeftSidebar()"
      />

      <app-journal-editor
        #editor
        [date]="activeDate()"
        [todayDate]="todayDate"
        [sidebarCollapsed]="sidebarCollapsed()"
        [rightPanelCollapsed]="inspectorCollapsed()"
        (datesChanged)="refreshDates()"
        (toggleSidebar)="shortcuts.toggleLeftSidebar()"
        (toggleRightPanel)="shortcuts.toggleRightInspector()"
      />

      @if (!inspectorCollapsed()) {
        <aside
          [style.width.px]="inspectorWidth()"
          [class.select-none]="isResizingInspector()"
          class="relative flex h-full shrink-0 flex-col bg-transparent"
        >
          <!-- Handle de redimensionado estilo columna de tabla -->
          <div
            role="separator"
            aria-orientation="vertical"
            [attr.aria-valuemin]="minInspectorWidth"
            [attr.aria-valuemax]="maxInspectorWidth"
            [attr.aria-valuenow]="inspectorWidth()"
            data-testid="inspector-resize-handle"
            (pointerdown)="onResizeStart($event)"
            (dblclick)="resetInspectorWidth()"
            class="group absolute -left-1.5 bottom-0 top-0 z-20 flex w-3 cursor-col-resize items-center justify-center"
          >
            <span
              class="h-full w-[2px] transition-colors duration-150"
              [style.background-color]="isResizingInspector() ? 'var(--accent-color)' : 'transparent'"
              [class.group-hover:bg-[var(--accent-color)]]="!isResizingInspector()"
            ></span>
          </div>
          <!-- Pulso del dia (KokonutUI Activity Rings, brand-only) -->
          <div class="flex shrink-0 items-center justify-between gap-2 bg-transparent px-3.5 py-3">
            <app-activity-rings
              class="min-w-0 flex-1"
              [rings]="pulseRings()"
              [size]="48"
              [compact]="true"
            />
            <button
              type="button"
              (click)="shortcuts.toggleRightInspector()"
              [title]="i18n.t().habits.togglePanel + ' (' + shortcuts.modKeyLabel + 'I)'"
              class="shrink-0 cursor-pointer rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-3.5 w-3.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>

          <!-- Bencho Sliding Segmented Tabs -->
          <div class="shrink-0 px-2.5 py-2">
            <app-segmented-tabs
              [tabs]="inspectorTabs()"
              [activeId]="activeTab()"
              size="sm"
              (selectTab)="onSelectInspectorTab($event)"
            />
          </div>

          @if (activeTab() === 'habits') {
            <app-habit-panel
              [date]="activeDate()"
              [todayDate]="todayDate"
              [embedded]="true"
              (catalogChanged)="onCatalogChanged()"
              (pulseChanged)="refreshPulse()"
            />
          } @else if (activeTab() === 'states') {
            <app-state-panel
              [date]="activeDate()"
              [todayDate]="todayDate"
              [embedded]="true"
              (catalogChanged)="onCatalogChanged()"
              (pulseChanged)="refreshPulse()"
            />
          } @else {
            <app-goal-panel
              [todayDate]="todayDate"
              (catalogChanged)="onCatalogChanged()"
              (pulseChanged)="refreshPulse()"
            />
          }
        </aside>
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly journalGateway = inject(JOURNAL_GATEWAY);
  private readonly habitGateway = inject(HABIT_GATEWAY);
  private readonly stateGateway = inject(STATE_GATEWAY);
  private readonly goalGateway = inject(GOAL_GATEWAY);
  readonly i18n = inject(I18nService);
  readonly shortcuts = inject(KeyboardShortcutsService);

  @ViewChild('editor') private editor?: JournalEditorComponent;

  readonly minInspectorWidth = MIN_INSPECTOR_WIDTH;
  readonly maxInspectorWidth = MAX_INSPECTOR_WIDTH;
  readonly inspectorWidth = signal<number>(loadInitialInspectorWidth());
  readonly isResizingInspector = signal(false);

  private resizeStartX = 0;
  private resizeStartWidth = MIN_INSPECTOR_WIDTH;

  readonly todayDate = formatTodayDateKey();
  readonly activeDate = signal<string>(this.todayDate);
  readonly dates = signal<string[]>([]);
  readonly sidebarCollapsed = computed(() => !this.shortcuts.leftSidebarOpen());
  readonly inspectorCollapsed = computed(() => !this.shortcuts.rightInspectorOpen());
  readonly activeTab = signal<InspectorTab>('habits');

  readonly habitsDone = signal(0);
  readonly habitsTotal = signal(0);
  readonly statesDone = signal(0);
  readonly statesTotal = signal(0);
  readonly goalsAvgProgress = signal(0);

  private lastNewSectionTick = 0;

  readonly pulseRings = computed((): ActivityRingItem[] => {
    const t = this.i18n.t().ui;
    const hTotal = this.habitsTotal();
    const hDone = this.habitsDone();
    const sTotal = this.statesTotal();
    const sDone = this.statesDone();
    const gPct = Math.round(this.goalsAvgProgress());

    return [
      {
        label: t.pulseHabits,
        valueText: `${hDone}/${hTotal}`,
        percent: hTotal > 0 ? Math.round((hDone / hTotal) * 100) : 0,
        color: 'var(--brand-series-1)',
      },
      {
        label: t.pulseStates,
        valueText: `${sDone}/${sTotal}`,
        percent: sTotal > 0 ? Math.round((sDone / sTotal) * 100) : 0,
        color: 'var(--brand-series-2)',
      },
      {
        label: t.pulseGoals,
        valueText: `${gPct}%`,
        percent: gPct,
        color: 'var(--brand-series-3)',
      },
    ];
  });

  constructor() {
    effect(() => {
      const tick = this.shortcuts.newJournalSectionTick();
      if (tick > this.lastNewSectionTick) {
        this.lastNewSectionTick = tick;
        this.editor?.requestAddSection();
      }
    });
  }

  async ngOnInit(): Promise<void> {
    await Promise.all([this.refreshDates(), this.refreshPulse()]);
  }

  async refreshDates(): Promise<void> {
    const allDates = await this.journalGateway.listDates();
    this.dates.set(allDates.filter((date) => date <= this.todayDate));
  }

  readonly inspectorTabs = computed((): SegmentedTabItem[] => [
    { id: 'habits', label: this.i18n.t().habits.title, count: this.habitsTotal() || undefined },
    { id: 'states', label: this.i18n.t().states.title, count: this.statesTotal() || undefined },
    { id: 'goals', label: this.i18n.t().goals.title },
  ]);

  onSelectInspectorTab(id: string): void {
    if (id === 'habits' || id === 'states' || id === 'goals') {
      this.activeTab.set(id);
    }
  }

  async refreshPulse(): Promise<void> {
    const date = this.activeDate();
    const [habitsRes, statesRes, goalsRes] = await Promise.allSettled([
      this.habitGateway.getDayLogs({ date }),
      this.stateGateway.getDayLogs({ date }),
      this.goalGateway.list({ status: 'ACTIVE' }),
    ]);

    if (habitsRes.status === 'fulfilled') {
      this.habitsTotal.set(habitsRes.value.items.length);
      this.habitsDone.set(
        habitsRes.value.items.filter(
          (i) => i.periodProgress?.completed ?? i.entry?.completed ?? false,
        ).length,
      );
    }

    if (statesRes.status === 'fulfilled') {
      this.statesTotal.set(statesRes.value.items.length);
      this.statesDone.set(
        statesRes.value.items.filter((i) => i.entry !== null && i.entry.value !== null).length,
      );
    }

    if (goalsRes.status === 'fulfilled') {
      const activeGoals = goalsRes.value;
      this.goalsAvgProgress.set(
        activeGoals.length === 0
          ? 0
          : activeGoals.reduce((acc, g) => acc + g.overallProgress, 0) / activeGoals.length,
      );
    }
  }

  onSelectDate(date: string): void {
    if (date <= this.todayDate) {
      this.activeDate.set(date);
      void this.refreshPulse();
    }
  }

  async onDeleteDate(date: string): Promise<void> {
    const wasActive = this.activeDate() === date;
    if (wasActive) {
      this.editor?.discardDate(date);
    }
    await this.journalGateway.deleteDay(date);
    await this.refreshDates();
    if (wasActive) {
      if (date !== this.todayDate) {
        this.activeDate.set(this.todayDate);
        void this.refreshPulse();
      } else {
        await this.editor?.loadDate(this.todayDate, false);
      }
    }
  }

  onCatalogChanged(): void {
    void this.editor?.refreshReferenceables();
    void this.refreshPulse();
  }

  onResizeStart(event: PointerEvent): void {
    event.preventDefault();
    this.isResizingInspector.set(true);
    this.resizeStartX = event.clientX;
    this.resizeStartWidth = this.inspectorWidth();
  }

  resetInspectorWidth(): void {
    this.inspectorWidth.set(MIN_INSPECTOR_WIDTH);
    this.persistInspectorWidth(MIN_INSPECTOR_WIDTH);
  }

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(event: PointerEvent): void {
    if (!this.isResizingInspector()) {
      return;
    }
    const delta = this.resizeStartX - event.clientX;
    this.inspectorWidth.set(clampInspectorWidth(this.resizeStartWidth + delta));
  }

  @HostListener('window:pointerup')
  onWindowPointerUp(): void {
    if (!this.isResizingInspector()) {
      return;
    }
    this.isResizingInspector.set(false);
    this.persistInspectorWidth(this.inspectorWidth());
  }

  private persistInspectorWidth(width: number): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(INSPECTOR_WIDTH_STORAGE_KEY, String(width));
    }
  }
}
