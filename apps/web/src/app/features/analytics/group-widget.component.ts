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
  stateUnit: string;
  goalNextMilestoneId: string | null;
  goalNextMilestoneTitle: string | null;
}

/**
 * Widget de Conjunto (homogeneo o mixto) en dos modos:
 * - `summary`: solo lectura con % agregado y tarjetas proporcionales al tamaño.
 * - `actions`: interactivo (marcar habitos, registrar/omitir estados, completar hitos).
 * Sin scroll interno: limita los elementos visibles segun (colSpan, rowSpan) y muestra `+N`.
 */
@Component({
  selector: 'app-group-widget',
  standalone: true,
  imports: [LineIconComponent],
  host: { class: 'flex min-h-0 flex-1 flex-col overflow-hidden' },
  template: `
    @if (resolvedMembers().length === 0) {
      <div class="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-center text-xs text-[var(--text-muted)]">
        {{ i18n.t().analytics.groupEmpty }}
      </div>
    } @else {
      <div class="flex min-h-0 flex-1 flex-col justify-between gap-2.5 overflow-hidden">
        <!-- Cabecera de progreso agregado -->
        <div class="flex shrink-0 items-center justify-between gap-3">
          <div class="flex items-baseline gap-2">
            <span class="font-mono text-2xl font-bold leading-none text-[var(--accent-color)]">
              {{ aggregatePercent() }}%
            </span>
            <span class="font-mono text-[10px] text-[var(--text-muted)]">
              {{ resolvedMembers().length }}
            </span>
          </div>
          <span class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ mode() === 'actions' ? i18n.t().analytics.groupTypeInteractive : i18n.t().analytics.groupTypeReadOnly }}
          </span>
        </div>

        @if (showAggregateBar()) {
          <div class="h-1.5 w-full shrink-0 overflow-hidden rounded-full bg-[rgba(238,227,225,0.12)]">
            <div
              class="h-full rounded-full bg-[var(--accent-color)] transition-all duration-200"
              [style.width.%]="aggregatePercent()"
            ></div>
          </div>
        }

        <!-- Grid sin scroll -->
        @if (maxVisible() > 0) {
          <div
            class="grid min-h-0 flex-1 content-start gap-2 overflow-hidden"
            [class.grid-cols-1]="gridColumns() === 1"
            [class.grid-cols-2]="gridColumns() === 2"
            [class.grid-cols-3]="gridColumns() === 3"
          >
            @for (m of visibleMembers(); track m.key) {
              <div
                class="flex min-w-0 flex-col justify-between gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2"
                [class.omitted-pattern]="m.entityType === 'state' && m.stateValue === null"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="flex min-w-0 items-center gap-1.5">
                    <app-line-icon [name]="m.icon" [size]="13" class="text-[var(--accent-color)]" />
                    <span class="truncate text-[11px] font-semibold text-[var(--text-primary)]">
                      {{ m.name }}
                    </span>
                  </span>
                  <span class="shrink-0 font-mono text-[10px] font-bold text-[var(--accent-color)]">
                    {{ m.metricText }}
                  </span>
                </div>

                @if (mode() === 'summary') {
                  @if (rowSpan() >= 2) {
                    <div class="h-1 w-full overflow-hidden rounded-full bg-[rgba(238,227,225,0.1)]">
                      <div
                        class="h-full rounded-full bg-[var(--accent-color)]"
                        [style.width.%]="m.progressPct"
                      ></div>
                    </div>
                  }
                } @else {
                  <!-- Controles interactivos por tipo -->
                  @if (m.entityType === 'habit' && m.isHabitBool) {
                    <button
                      type="button"
                      [attr.data-testid]="'group-habit-toggle-' + m.entityId"
                      (click)="toggleHabitBoolean.emit({ habitId: m.entityId, completed: !m.habitCompleted })"
                      class="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[10px] font-semibold transition-colors"
                      [style.border-color]="m.habitCompleted ? 'var(--accent-color)' : null"
                      [style.color]="m.habitCompleted ? 'var(--accent-color)' : 'var(--text-muted)'"
                    >
                      <span>{{ m.habitCompleted ? '✓' : '○' }}</span>
                      <span class="font-mono">{{ m.habitCompleted ? '100%' : '0%' }}</span>
                    </button>
                  } @else if (m.entityType === 'habit' && m.isHabitDiscrete) {
                    <div class="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        (click)="changeHabitValue.emit({ habitId: m.entityId, value: Math.max(0, m.habitValue - 1) })"
                        class="h-6 w-6 cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] font-mono text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                      >
                        −
                      </button>
                      <span class="font-mono text-[11px] font-bold text-[var(--text-primary)]">
                        {{ m.habitValue }}/{{ m.habitThreshold }}
                      </span>
                      <button
                        type="button"
                        (click)="changeHabitValue.emit({ habitId: m.entityId, value: m.habitValue + 1 })"
                        class="h-6 w-6 cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] font-mono text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                      >
                        +
                      </button>
                    </div>
                  } @else if (m.entityType === 'state') {
                    <div class="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        (click)="stepState(m, -1)"
                        class="h-6 w-6 cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] font-mono text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        (click)="logStateValue.emit({ stateId: m.entityId, value: null })"
                        class="flex-1 cursor-pointer truncate rounded-md border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      >
                        {{ i18n.t().analytics.stateOmitShort }}
                      </button>
                      <button
                        type="button"
                        (click)="stepState(m, 1)"
                        class="h-6 w-6 cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] font-mono text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                      >
                        +
                      </button>
                    </div>
                  } @else if (m.entityType === 'goal') {
                    @if (m.goalNextMilestoneId) {
                      <button
                        type="button"
                        (click)="toggleGoalMilestone.emit({ goalId: m.entityId, milestoneId: m.goalNextMilestoneId!, completed: true })"
                        class="truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 text-left text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                      >
                        ○ {{ m.goalNextMilestoneTitle || i18n.t().analytics.goalNextMilestone }}
                      </button>
                    } @else {
                      <div class="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(238,227,225,0.12)]">
                        <div
                          class="h-full rounded-full bg-[var(--accent-color)]"
                          [style.width.%]="m.progressPct"
                        ></div>
                      </div>
                    }
                  }
                }
              </div>
            }
          </div>
        }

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
        const completed = day?.entry?.completed ?? false;
        const val = day?.entry?.value ?? 0;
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
          stateUnit: '',
          goalNextMilestoneId: null,
          goalNextMilestoneTitle: null,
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
          metricText: value === null ? '—' : `${value.toFixed(decimals)}${def.unit ? ' ' + def.unit : ''}`,
          progressPct: pct,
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
          stateUnit: def.unit ?? '',
          goalNextMilestoneId: null,
          goalNextMilestoneTitle: null,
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
          stateUnit: '',
          goalNextMilestoneId: nextMs?.id ?? null,
          goalNextMilestoneTitle: nextMs?.title ?? null,
        });
      }
    }
    return views;
  });

  readonly aggregatePercent = computed(() => {
    const list = this.resolvedMembers();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, m) => acc + m.progressPct, 0);
    return Math.round(sum / list.length);
  });

  readonly gridColumns = computed(() => {
    const c = this.colSpan();
    if (c >= 6) return 3;
    if (c >= 3) return 2;
    return 1;
  });

  readonly showAggregateBar = computed(() => this.rowSpan() >= 2 || this.colSpan() >= 4);

  readonly maxVisible = computed(() => {
    const c = this.colSpan();
    const r = this.rowSpan();
    if (this.mode() === 'summary') {
      if (r === 1 && c <= 2) return 0;
      if (c <= 2 && r === 2) return 3;
      if (c <= 4 && r === 2) return 4;
      if (c <= 4 && r >= 3) return 6;
      if (c >= 6 && r === 2) return 6;
      return 9;
    }

    // Modo interactivo (cada tarjeta necesita mas altura para sus botones)
    if (c <= 2 && r === 2) return 2;
    if (c <= 4 && r === 2) return 4;
    if (c <= 4 && r >= 3) return 6;
    if (c >= 6 && r === 2) return 6;
    if (c >= 6 && r === 3) return 9;
    return 12;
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
