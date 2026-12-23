import { Component, computed, inject, input, output, signal } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { RollingNumberComponent } from '../../shared/ui/rolling-number.component';
import {
  collectiveLevelColor,
  complianceTextColor,
  type CollectiveComplianceStats,
  type CollectiveHeatmapCell,
  type CollectiveHeatmapData,
  type CollectiveHeatmapLevel,
} from './habits-heatmap.helper';

@Component({
  selector: 'app-habit-collective-summary',
  standalone: true,
  imports: [LineIconComponent, RollingNumberComponent],
  host: { class: 'block' },
  template: `
    <section
      data-testid="habit-collective-summary"
      class="rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
    >
      <div class="flex flex-col gap-5 lg:flex-row lg:items-stretch">
        <!-- Left block: N active habits + M% compliance (A) + daily % (B) -->
        <div class="flex shrink-0 flex-row items-end justify-between gap-4 lg:w-44 lg:flex-col lg:items-start lg:justify-between">
          <div class="space-y-4">
            <div>
              <p class="font-mono text-5xl font-bold leading-none tracking-tight text-[var(--text-primary)]">
                <app-rolling-number [value]="activeCount()" />
              </p>
              <p class="mt-1.5 text-sm leading-snug text-[var(--text-muted)]">
                @if (i18n.language() === 'en') {
                  <span class="font-semibold text-[var(--accent-color)]">{{ i18n.t().habits.activeWord }}</span>
                  <span> {{ i18n.t().habits.activeHabitsWord }}</span>
                } @else {
                  <span>{{ i18n.t().habits.activeHabitsWord }} </span>
                  <span class="font-semibold text-[var(--accent-color)]">{{ i18n.t().habits.activeWord }}</span>
                }
              </p>
            </div>

            <!-- Option A: M% cumplimiento (translucent coverage scale color, 7/10 % sign) -->
            <div>
              <p
                data-testid="collective-compliance-period"
                class="font-mono text-2xl font-bold leading-none"
                [style.color]="periodComplianceColor()"
              >
                <app-rolling-number
                  [value]="compliance().periodPercent"
                  suffix="%"
                  [suffixScale]="0.7"
                />
              </p>
              <p class="mt-1 text-xs leading-tight text-[var(--text-muted)]">
                {{ i18n.t().habits.complianceLabel }}
              </p>

              <!-- Option B: % completed on selected day / today (smaller underneath) -->
              <p
                data-testid="collective-compliance-day"
                class="mt-1.5 flex items-baseline gap-1.5 font-mono text-[11px]"
              >
                <span class="font-bold" [style.color]="dayComplianceColor()">
                  <app-rolling-number
                    [value]="compliance().selectedDayPercent"
                    suffix="%"
                    [suffixScale]="0.7"
                  />
                </span>
                <span class="text-[var(--text-muted)]">
                  {{ selectedDate() === todayDate() ? i18n.t().habits.todayLabel.toLowerCase() : selectedDate() }}
                </span>
              </p>
            </div>
          </div>

          @if (selectedDate() !== todayDate()) {
            <button
              type="button"
              (click)="selectDate.emit(todayDate())"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--accent-color)]/60 bg-[var(--bg-primary)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--accent-color)] transition-colors hover:bg-[var(--accent-color)] hover:text-[var(--bg-primary)]"
              [title]="i18n.t().habits.backToToday"
            >
              <span>{{ selectedDate() }}</span>
              <app-line-icon name="close" [size]="11" [strokeWidth]="2.5" />
            </button>
          }
        </div>

        <!-- Main block: 1-year collective heatmap (click filters day) -->
        <div class="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div class="overflow-x-auto pb-1">
            <svg
              viewBox="0 0 742 114"
              class="h-auto w-full min-w-[600px]"
              role="img"
              [attr.aria-label]="i18n.t().habits.title"
            >
              @for (m of heatmap().monthLabels; track m.col + m.label) {
                <text
                  [attr.x]="m.col * 14"
                  y="11"
                  fill="rgba(238,227,225,0.52)"
                  font-size="9.5"
                  font-family="Source Code Pro, monospace"
                  font-weight="600"
                >
                  {{ m.label }}
                </text>
              }

              @for (cell of heatmap().cells; track cell.date) {
                @if (cell.visible) {
                  <rect
                    [attr.x]="cell.col * 14"
                    [attr.y]="cell.row * 14 + 18"
                    width="11"
                    height="11"
                    rx="3"
                    [attr.fill]="levelColor(cell.level)"
                    [attr.stroke]="
                      cell.date === selectedDate()
                        ? '#EEE3E1'
                        : hovered()?.date === cell.date
                          ? 'rgba(238,227,225,0.65)'
                          : 'none'
                    "
                    [attr.stroke-width]="cell.date === selectedDate() ? 1.8 : 1.2"
                    class="cursor-pointer transition-opacity duration-150"
                    (click)="selectDate.emit(cell.date)"
                    (mouseenter)="hovered.set(cell)"
                    (mouseleave)="hovered.set(null)"
                  >
                    <title>{{ cell.date }} · {{ cell.completedCount }}/{{ cell.totalActive }} ({{ cell.percent }}%)</title>
                  </rect>
                } @else {
                  <rect
                    [attr.x]="cell.col * 14"
                    [attr.y]="cell.row * 14 + 18"
                    width="11"
                    height="11"
                    rx="3"
                    fill="transparent"
                    class="pointer-events-none opacity-0"
                  />
                }
              }
            </svg>
          </div>

          <div class="flex min-h-7 flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
              <div class="flex items-center gap-1.5 font-mono text-[10px]">
                <span>0%</span>
                @for (lvl of legendLevels; track lvl) {
                  <span
                    class="h-2.5 w-2.5 rounded-[3px]"
                    [style.background]="levelColor(lvl)"
                    [title]="lvl * 25 + '%'"
                  ></span>
                }
                <span>100%</span>
              </div>

              @if (hovered(); as cell) {
                <span class="inline-flex items-center gap-1.5 rounded-md border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)]">
                  {{ cell.date }} · {{ cell.completedCount }}/{{ cell.totalActive }} ({{ cell.percent }}%)
                </span>
              }
            </div>

            <!-- Bottom-right collective streak (100% days) -->
            <span
              data-testid="collective-streak-badge"
              [title]="i18n.t().habits.collectiveStreakLabel"
              class="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] px-2.5 py-1 font-mono text-xs font-bold transition-colors"
              [style.background-color]="collectiveStreak() > 0 ? 'var(--surface-aux)' : 'var(--bg-primary)'"
              [style.border-color]="collectiveStreak() > 0 ? 'var(--accent-color)' : 'var(--border-subtle)'"
              [style.color]="collectiveStreak() > 0 ? 'var(--text-primary)' : 'var(--text-muted)'"
            >
              <app-line-icon
                name="flame"
                [size]="13"
                [animated]="collectiveStreak() > 0"
                [style.color]="collectiveStreak() > 0 ? 'var(--accent-color)' : 'var(--text-muted)'"
              />
              <app-rolling-number [value]="collectiveStreak()" suffix="d" />
            </span>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class HabitCollectiveSummaryComponent {
  readonly i18n = inject(I18nService);

  readonly activeCount = input.required<number>();
  readonly heatmap = input.required<CollectiveHeatmapData>();
  readonly compliance = input.required<CollectiveComplianceStats>();
  readonly collectiveStreak = input.required<number>();
  readonly selectedDate = input.required<string>();
  readonly todayDate = input.required<string>();

  readonly selectDate = output<string>();

  readonly hovered = signal<CollectiveHeatmapCell | null>(null);
  readonly legendLevels: ReadonlyArray<CollectiveHeatmapLevel> = [0, 1, 2, 3, 4];

  readonly periodComplianceColor = computed(() =>
    complianceTextColor(this.compliance().periodPercent),
  );

  readonly dayComplianceColor = computed(() =>
    complianceTextColor(this.compliance().selectedDayPercent),
  );

  levelColor(level: CollectiveHeatmapLevel): string {
    return collectiveLevelColor(level);
  }
}
