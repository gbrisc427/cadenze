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
import { LineIconComponent, type LineIconName } from '../../shared/ui/line-icon.component';

interface ResolvedMemberView {
  key: string;
  entityType: 'habit' | 'state' | 'goal';
  entityId: string;
  icon: LineIconName;
  name: string;
  metricText: string;
  progressPct: number;
  isDoneToday: boolean;
  isHabitBool: boolean;
  isHabitDiscrete: boolean;
  habitCompleted: boolean;
  habitValue: number;
  habitThreshold: number;
  stateValue: number | null;
  stateMin: number;
  stateMax: number;
  stateStep: number;
  stateDecimals: number;
  goalNextMilestoneId: string | null;
}

const RING_RADIUS = 13;
const RING_CIRC = 2 * Math.PI * RING_RADIUS;

/**
 * Conjuntos editoriales cohesionados (sin sub-tarjetas recargadas ni scroll interno):
 * - `summary` ("Pulso del bloque"): mini anillo + lista limpia con divisores finos.
 * - `actions` ("Rutina diaria"): barra superior de avance + filas tactiles unificadas.
 */
@Component({
  selector: 'app-group-widget',
  standalone: true,
  imports: [LineIconComponent],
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
            <svg viewBox="0 0 34 34" class="h-9 w-9 -rotate-90">
              <circle cx="17" cy="17" [attr.r]="ringRadius" fill="none" stroke="rgba(238,227,225,0.12)" stroke-width="3.5" />
              <circle
                cx="17"
                cy="17"
                [attr.r]="ringRadius"
                fill="none"
                stroke="var(--accent-color)"
                stroke-width="3.5"
                stroke-linecap="round"
                [attr.stroke-dasharray]="ringCirc"
                [attr.stroke-dashoffset]="ringDashOffset()"
                class="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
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
  readonly ringRadius = RING_RADIUS;
  readonly ringCirc = RING_CIRC;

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

  readonly resolvedMembers = computed((): ResolvedMemberView[] => {
    const habitDayMap = new Map(this.habitDays().map((h) => [h.habit.id, h]));
    const habitSummaryMap = new Map(this.habitSummaries().map((h) => [h.habit.id, h]));
    const stateDayMap = new Map(this.stateDays().map((s) => [s.state.id, s]));
    const stateSeriesMap = new Map(this.stateSeries().map((s) => [s.state.id, s]));
    const goalMap = new Map(this.goals().map((g) => [g.goal.id, g]));

    const views: ResolvedMemberView[] = [];
    for (const member of this.members()) {
      if (member.entityType === 'habit') {
        const day = habitDayMap.get(member.entityId);
        const summary = habitSummaryMap.get(member.entityId);
        const def = day?.habit ?? summary?.habit;
        if (!def) continue;
        const completed = day?.periodProgress?.completed ?? day?.entry?.completed ?? false;
        const val =
          def.recurrence !== 'DAILY'
            ? (day?.periodProgress?.currentValue ?? day?.entry?.value ?? 0)
            : (day?.entry?.value ?? 0);
        const threshold = def.targetThreshold || 1;
        const pct = def.modality === 'BOOLEAN'
          ? (completed ? 100 : 0)
          : Math.min(100, Math.round((val / threshold) * 100));
        views.push({
          key: `habit:${def.id}`,
          entityType: 'habit',
          entityId: def.id,
          icon: 'habits',
          name: def.name,
          metricText: def.modality === 'BOOLEAN'
            ? (completed ? '✓' : `${summary?.currentStreak ?? 0}d`)
            : `${val}/${threshold}`,
          progressPct: pct,
          isDoneToday: completed,
          isHabitBool: def.modality === 'BOOLEAN',
          isHabitDiscrete: def.modality === 'DISCRETE',
          habitCompleted: completed,
          habitValue: val,
          habitThreshold: threshold,
          stateValue: null,
          stateMin: 0,
          stateMax: 10,
          stateStep: 1,
          stateDecimals: 0,
          goalNextMilestoneId: null,
        });
      } else if (member.entityType === 'state') {
        const day = stateDayMap.get(member.entityId);
        const series = stateSeriesMap.get(member.entityId);
        const def = day?.state ?? series?.state;
        if (!def) continue;
        const value = day?.entry?.value ?? null;
        const decimals = Math.max(0, Math.min(4, def.decimalPlaces ?? 0));
        const step = 1 / 10 ** decimals;
        const span = Math.max(0.0001, def.maxScale - def.minScale);
        const pct = value === null ? 0 : Math.max(0, Math.min(100, Math.round(((value - def.minScale) / span) * 100)));
        views.push({
          key: `state:${def.id}`,
          entityType: 'state',
          entityId: def.id,
          icon: 'states',
          name: def.name,
          metricText: value === null ? '—' : value.toFixed(decimals),
          progressPct: pct,
          isDoneToday: value !== null,
          isHabitBool: false,
          isHabitDiscrete: false,
          habitCompleted: false,
          habitValue: 0,
          habitThreshold: 1,
          stateValue: value,
          stateMin: def.minScale,
          stateMax: def.maxScale,
          stateStep: step,
          stateDecimals: decimals,
          goalNextMilestoneId: null,
        });
      } else {
        const g = goalMap.get(member.entityId);
        if (!g) continue;
        const nextMs = g.goal.milestones.find((ms) => !ms.completed) ?? null;
        views.push({
          key: `goal:${g.goal.id}`,
          entityType: 'goal',
          entityId: g.goal.id,
          icon: 'goals',
          name: g.goal.title,
          metricText: `${Math.round(g.overallProgress)}%`,
          progressPct: Math.round(g.overallProgress),
          isDoneToday: g.overallProgress >= 100,
          isHabitBool: false,
          isHabitDiscrete: false,
          habitCompleted: false,
          habitValue: 0,
          habitThreshold: 1,
          stateValue: null,
          stateMin: 0,
          stateMax: 10,
          stateStep: 1,
          stateDecimals: 0,
          goalNextMilestoneId: nextMs?.id ?? null,
        });
      }
    }
    return views;
  });

  readonly doneCount = computed(() =>
    this.resolvedMembers().filter((m) => m.isDoneToday).length,
  );

  readonly aggregatePercent = computed(() => {
    const list = this.resolvedMembers();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, m) => acc + m.progressPct, 0);
    return Math.round(sum / list.length);
  });

  readonly ringDashOffset = computed(() => {
    const pct = Math.max(0, Math.min(100, this.aggregatePercent()));
    return RING_CIRC * (1 - pct / 100);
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

  stepState(member: ResolvedMemberView, dir: -1 | 1): void {
    const base = member.stateValue ?? Math.round((member.stateMin + member.stateMax) / 2);
    const factor = 10 ** member.stateDecimals;
    const next = Math.max(
      member.stateMin,
      Math.min(member.stateMax, Math.round((base + dir * member.stateStep) * factor) / factor),
    );
    this.logStateValue.emit({ stateId: member.entityId, value: next });
  }
}
