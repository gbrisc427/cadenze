import { Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { RollingNumberComponent } from '../../shared/ui/rolling-number.component';
import {
  StackedBarComponent,
  type StackedBarSegment,
} from '../../shared/ui/stacked-bar.component';
import { complianceTextColor } from '../habits/habits-heatmap.helper';

@Component({
  selector: 'app-goal-collective-summary',
  standalone: true,
  imports: [LineIconComponent, RollingNumberComponent, StackedBarComponent],
  host: { class: 'block' },
  template: `
    <section
      data-testid="goal-collective-summary"
      class="rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
    >
      <div class="flex flex-col gap-5 lg:flex-row lg:items-stretch">
        <!-- Left block: N active goals + M% average progress -->
        <div class="flex shrink-0 flex-row items-end justify-between gap-4 lg:w-48 lg:flex-col lg:items-start lg:justify-between">
          <div class="space-y-4">
            <div>
              <p class="font-mono text-5xl font-bold leading-none tracking-tight text-[var(--text-primary)]">
                <app-rolling-number [value]="activeCount()" />
              </p>
              <p class="mt-1.5 text-sm leading-snug text-[var(--text-muted)]">
                @if (i18n.language() === 'en') {
                  <span class="font-semibold text-[var(--accent-color)]">{{ i18n.t().goals.activeWord }}</span>
                  <span> {{ i18n.t().goals.activeGoalsWord }}</span>
                } @else {
                  <span>{{ i18n.t().goals.activeGoalsWord }} </span>
                  <span class="font-semibold text-[var(--accent-color)]">{{ i18n.t().goals.activeWord }}</span>
                }
              </p>
            </div>

            <div>
              <p
                data-testid="goal-summary-avg-progress"
                class="font-mono text-2xl font-bold leading-none"
                [style.color]="progressColor()"
              >
                <app-rolling-number
                  [value]="avgActiveProgress()"
                  suffix="%"
                  [suffixScale]="0.7"
                />
              </p>
              <p class="mt-1 text-xs leading-tight text-[var(--text-muted)]">
                {{ i18n.t().goals.avgProgress }}
              </p>
            </div>
          </div>
        </div>

        <!-- Right block: 4 status counters + stacked distribution bar + nearest deadline -->
        <div class="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5">
              <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().goals.statusDraft }}
              </p>
              <p class="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
                <app-rolling-number [value]="draftCount()" />
              </p>
            </div>
            <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5">
              <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().goals.statusActive }}
              </p>
              <p class="mt-1 font-mono text-xl font-bold text-[var(--accent-color)]">
                <app-rolling-number [value]="activeCount()" />
              </p>
            </div>
            <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5">
              <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().goals.statusCompleted }}
              </p>
              <p class="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
                <app-rolling-number [value]="completedCount()" />
              </p>
            </div>
            <div class="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5">
              <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().goals.statusAbandoned }}
              </p>
              <p class="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
                <app-rolling-number [value]="abandonedCount()" />
              </p>
            </div>
          </div>

          <app-stacked-bar [segments]="segments()" />

          <div class="flex min-h-7 items-center justify-end">
            @if (nearestDeadlineDays() !== null) {
              <span
                data-testid="goal-nearest-deadline-badge"
                class="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] px-2.5 py-1 font-mono text-xs font-bold transition-colors"
                [style.background-color]="nearestDeadlineDays()! < 0 ? 'var(--surface-aux)' : 'var(--bg-primary)'"
                [style.border-color]="nearestDeadlineDays()! < 0 ? 'var(--accent-color)' : 'var(--border-subtle)'"
                [style.color]="nearestDeadlineDays()! < 0 ? 'var(--accent-color)' : 'var(--text-primary)'"
              >
                <app-line-icon name="calendar" [size]="12" />
                <span class="font-sans text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ i18n.t().goals.nearestDeadline }}
                </span>
                @if (nearestDeadlineDays() === 0) {
                  <span>{{ i18n.t().goals.dueToday }}</span>
                } @else if (nearestDeadlineDays()! < 0) {
                  <span>{{ i18n.t().goals.overdueDays }}</span>
                  <app-rolling-number [value]="absDays()" suffix="d" />
                } @else {
                  <app-rolling-number [value]="nearestDeadlineDays()!" suffix="d" />
                }
              </span>
            }
          </div>
        </div>
      </div>
    </section>
  `,
})
export class GoalCollectiveSummaryComponent {
  readonly i18n = inject(I18nService);

  readonly activeCount = input.required<number>();
  readonly draftCount = input.required<number>();
  readonly completedCount = input.required<number>();
  readonly abandonedCount = input.required<number>();
  readonly avgActiveProgress = input.required<number>();
  readonly nearestDeadlineDays = input<number | null>(null);

  readonly progressColor = computed(() => complianceTextColor(this.avgActiveProgress()));
  readonly absDays = computed(() => Math.abs(this.nearestDeadlineDays() ?? 0));

  readonly segments = computed((): StackedBarSegment[] => {
    const t = this.i18n.t().goals;
    return [
      { label: t.statusDraft, value: this.draftCount(), color: 'rgba(238,227,225,0.28)' },
      { label: t.statusActive, value: this.activeCount(), color: 'var(--accent-color)' },
      { label: t.statusCompleted, value: this.completedCount(), color: 'var(--surface-aux)' },
      { label: t.statusAbandoned, value: this.abandonedCount(), color: '#EEE3E1' },
    ];
  });
}
