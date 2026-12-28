import { Component, computed, inject, input, output } from '@angular/core';
import type {
  AnalyticsGroupMember,
  GoalWithProgress,
  HabitAnalyticsSummary,
  HabitDayItem,
  StateAnalyticsSeries,
  StateDayItem,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { ProgressRingComponent } from '../../shared/ui/progress-ring.component';
import { resolveGroupMembers, type ResolvedGroupMemberView } from './group-members.helper';

/**
 * Conjuntos editoriales cohesionados (sin sub-tarjetas recargadas ni scroll interno):
 * - `summary` ("Pulso del bloque"): mini anillo + lista limpia con divisores finos.
 * - `actions` ("Rutina diaria"): barra superior de avance + filas tactiles unificadas.
 */
@Component({
  selector: 'app-group-widget',
  standalone: true,
  imports: [LineIconComponent, ProgressRingComponent],
  host: { class: '@container flex min-h-0 flex-1 flex-col overflow-hidden' },
  template: `
    @if (resolvedMembers().length === 0) {
      <div class="glass-well flex flex-1 items-center justify-center rounded-xl border-dashed px-3 text-center text-xs text-[var(--text-muted)]">
        {{ i18n.t().analytics.groupEmpty }}
      </div>
    } @else if (mode() === 'summary') {
      <!-- ==================== PULSO DEL BLOQUE (LECTURA) ==================== -->
      <div class="flex min-h-0 flex-1 flex-col justify-between gap-2.5 overflow-hidden">
        <div class="flex shrink-0 items-center gap-3">
          <div class="relative flex h-9 w-9 shrink-0 items-center justify-center">
            <app-progress-ring
              [progress]="aggregatePercent()"
              [size]="34"
              [strokeWidth]="3.5"
            />
            <span class="absolute font-mono text-[9px] font-bold text-[var(--text-primary)]">
              {{ aggregatePercent() }}%
            </span>
          </div>

          <div class="min-w-0 flex-1">
            <p class="font-mono text-sm font-bold leading-none text-[var(--text-primary)]">
              {{ doneCount() }}/{{ resolvedMembers().length }}
            </p>
            <p class="mt-0.5 text-[10px] text-[var(--text-muted)]">
              {{ i18n.t().analytics.groupPulseDone }}
            </p>
          </div>
        </div>

        @if (maxVisible() > 0) {
          <ul class="min-h-0 flex-1 divide-y divide-[var(--border-divider)] overflow-hidden">
            @for (m of visibleMembers(); track m.key) {
              <li class="flex items-center gap-1.5 py-1.5 @[230px]:gap-2.5 @[230px]:py-2">
                <app-line-icon [name]="m.icon" [size]="13" class="shrink-0 text-[var(--accent-color)]" />
                <span class="min-w-0 flex-1 truncate text-xs font-medium text-[var(--text-primary)]">
                  {{ m.name }}
                </span>
                @if (colSpan() >= 3) {
                  <div class="hidden h-1 w-14 shrink-0 overflow-hidden rounded-full bg-[rgba(238,227,225,0.1)] @[260px]:block">
                    <div
                      class="h-full rounded-full bg-[var(--accent-color)]"
                      [style.width.%]="m.progressPct"
                    ></div>
                  </div>
                }
                <span class="shrink-0 font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                  {{ m.metricText }}
                </span>
              </li>
            }
          </ul>
        }

        @if (hiddenCount() > 0) {
          <p class="shrink-0 text-right font-mono text-[10px] text-[var(--text-muted)]">
            +{{ hiddenCount() }} {{ i18n.t().analytics.moreItems }}
          </p>
        }
      </div>
    } @else {
      <!-- ==================== RUTINA DIARIA (INTERACTIVA) ==================== -->
      <div class="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
        <div class="shrink-0 space-y-1.5">
          <div class="flex items-center justify-between font-mono text-[10px]">
            <span class="text-[var(--text-muted)]">
              {{ doneCount() }}/{{ resolvedMembers().length }} {{ i18n.t().analytics.groupRoutineToday }}
            </span>
            <span class="font-bold text-[var(--accent-color)]">{{ aggregatePercent() }}%</span>
          </div>
          <div class="h-1 w-full overflow-hidden rounded-full bg-[rgba(238,227,225,0.1)]">
            <div
              class="h-full rounded-full bg-[var(--accent-color)] transition-all duration-300"
              [style.width.%]="aggregatePercent()"
            ></div>
          </div>
        </div>

        <ul class="min-h-0 flex-1 divide-y divide-[var(--border-divider)] overflow-hidden">
          @for (m of visibleMembers(); track m.key) {
            <li class="flex items-center justify-between gap-1.5 py-1.5 @[230px]:gap-2.5 @[230px]:py-2">
              <div class="flex min-w-0 flex-1 items-center gap-2">
                <app-line-icon
                  [name]="m.icon"
                  [size]="13"
                  class="shrink-0"
                  [style.color]="m.isDoneToday ? 'var(--accent-color)' : 'var(--text-muted)'"
                />
                <span
                  class="truncate text-xs font-medium transition-colors"
                  [class.text-[var(--text-primary)]]="!m.isDoneToday"
                  [class.text-[var(--text-muted)]]="m.isDoneToday"
                >
                  {{ m.name }}
                </span>
              </div>

              @if (m.entityType === 'habit' && m.isHabitBool) {
                <button
                  type="button"
                  [attr.data-testid]="'group-habit-toggle-' + m.entityId"
                  (click)="toggleHabitBoolean.emit({ habitId: m.entityId, completed: !m.habitCompleted })"
                  class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors"
                  [style.background-color]="m.habitCompleted ? 'var(--accent-color)' : 'var(--bg-elevated)'"
                  [style.border]="m.habitCompleted ? '1px solid var(--accent-color)' : '1px solid var(--border-strong)'"
                >
                  <span
                    class="h-3.5 w-3.5 rounded-full transition-transform duration-200"
                    [style.background-color]="m.habitCompleted ? 'var(--bg-primary)' : 'rgba(238,227,225,0.55)'"
                    [style.transform]="m.habitCompleted ? 'translateX(15px)' : 'translateX(0)'"
                  ></span>
                </button>
              } @else if (m.entityType === 'habit' && m.isHabitDiscrete) {
                <div
                  class="inline-flex shrink-0 items-center rounded-full border bg-[var(--bg-primary)] font-mono text-[10px]"
                  [style.border-color]="m.habitCompleted ? 'var(--accent-color)' : 'var(--border-subtle)'"
                >
                  <button
                    type="button"
                    (click)="changeHabitValue.emit({ habitId: m.entityId, value: Math.max(0, m.habitValue - 1) })"
                    class="cursor-pointer px-2 py-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >−</button>
                  <span class="font-bold" [style.color]="m.habitCompleted ? 'var(--accent-color)' : 'var(--text-primary)'">
                    {{ m.habitValue }}/{{ m.habitThreshold }}
                  </span>
                  <button
                    type="button"
                    (click)="changeHabitValue.emit({ habitId: m.entityId, value: m.habitValue + 1 })"
                    class="cursor-pointer px-2 py-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >+</button>
                </div>
              } @else if (m.entityType === 'state') {
                <div class="inline-flex shrink-0 items-center gap-1 font-mono text-[10px]">
                  <div class="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                    <button type="button" (click)="stepState(m, -1)" class="cursor-pointer px-1.5 py-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]">−</button>
                    <span class="px-1 font-bold text-[var(--text-primary)]">{{ m.metricText }}</span>
                    <button type="button" (click)="stepState(m, 1)" class="cursor-pointer px-1.5 py-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]">+</button>
                  </div>
                  <button
                    type="button"
                    (click)="logStateValue.emit({ stateId: m.entityId, value: null })"
                    [title]="i18n.t().analytics.stateOmitShort"
                    class="hidden cursor-pointer rounded-full border border-[var(--border-subtle)] px-1 py-0.5 text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)] @[210px]:inline-flex @[230px]:px-1.5"
                  >—</button>
                </div>
              } @else {
                @if (m.goalNextMilestoneId) {
                  <button
                    type="button"
                    (click)="toggleGoalMilestone.emit({ goalId: m.entityId, milestoneId: m.goalNextMilestoneId!, completed: true })"
                    class="shrink-0 cursor-pointer rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
                  >
                    +1 · {{ m.progressPct }}%
                  </button>
                } @else {
                  <span class="shrink-0 font-mono text-[10px] font-bold text-[var(--accent-color)]">
                    {{ m.progressPct }}%
                  </span>
                }
              }
            </li>
          }
        </ul>

        @if (hiddenCount() > 0) {
          <p class="shrink-0 text-right font-mono text-[10px] text-[var(--text-muted)]">
            +{{ hiddenCount() }} {{ i18n.t().analytics.moreItems }}
          </p>
        }
      </div>
    }
  `,
})
export class GroupWidgetComponent {
  readonly i18n = inject(I18nService);
  protected readonly Math = Math;

  readonly mode = input<'summary' | 'actions'>('summary');
  readonly members = input<ReadonlyArray<AnalyticsGroupMember>>([]);
  readonly colSpan = input<number>(2);
  readonly rowSpan = input<number>(2);
  readonly habitDays = input<ReadonlyArray<HabitDayItem>>([]);
  readonly stateDays = input<ReadonlyArray<StateDayItem>>([]);
  readonly goals = input<ReadonlyArray<GoalWithProgress>>([]);
  readonly habitSummaries = input<ReadonlyArray<HabitAnalyticsSummary>>([]);
  readonly stateSeries = input<ReadonlyArray<StateAnalyticsSeries>>([]);

  readonly toggleHabitBoolean = output<{ habitId: string; completed: boolean }>();
  readonly changeHabitValue = output<{ habitId: string; value: number }>();
  readonly logStateValue = output<{ stateId: string; value: number | null }>();
  readonly toggleGoalMilestone = output<{
    goalId: string;
    milestoneId: string;
    completed: boolean;
  }>();

  readonly resolvedMembers = computed((): ResolvedGroupMemberView[] =>
    resolveGroupMembers({
      members: this.members(),
      habitDays: this.habitDays(),
      habitSummaries: this.habitSummaries(),
      stateDays: this.stateDays(),
      stateSeries: this.stateSeries(),
      goals: this.goals(),
    }),
  );

  readonly doneCount = computed(() =>
    this.resolvedMembers().filter((m) => m.isDoneToday).length,
  );

  readonly aggregatePercent = computed(() => {
    const list = this.resolvedMembers();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, m) => acc + m.progressPct, 0);
    return Math.round(sum / list.length);
  });

  readonly maxVisible = computed(() => {
    const r = this.rowSpan();
    if (this.mode() === 'summary') {
      if (r <= 1) return 0;
      if (r === 2) return this.colSpan() >= 3 ? 4 : 3;
      return 6;
    }
    if (r === 2) return 3;
    return 7;
  });

  readonly visibleMembers = computed(() =>
    this.resolvedMembers().slice(0, this.maxVisible()),
  );

  readonly hiddenCount = computed(() =>
    Math.max(0, this.resolvedMembers().length - this.maxVisible()),
  );

  stepState(member: ResolvedGroupMemberView, dir: -1 | 1): void {
    const base = member.stateValue ?? Math.round((member.stateMin + member.stateMax) / 2);
    const factor = 10 ** member.stateDecimals;
    const next = Math.max(
      member.stateMin,
      Math.min(member.stateMax, Math.round((base + dir * member.stateStep) * factor) / factor),
    );
    this.logStateValue.emit({ stateId: member.entityId, value: next });
  }
}
