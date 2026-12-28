import type {
  AnalyticsGroupMember,
  GoalWithProgress,
  HabitAnalyticsSummary,
  HabitDayItem,
  StateAnalyticsSeries,
  StateDayItem,
} from '@cadenze/shared';
import type { LineIconName } from '../../shared/ui/line-icon.component';

export interface ResolvedGroupMemberView {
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

export interface GroupMembersInput {
  members: ReadonlyArray<AnalyticsGroupMember>;
  habitDays: ReadonlyArray<HabitDayItem>;
  habitSummaries: ReadonlyArray<HabitAnalyticsSummary>;
  stateDays: ReadonlyArray<StateDayItem>;
  stateSeries: ReadonlyArray<StateAnalyticsSeries>;
  goals: ReadonlyArray<GoalWithProgress>;
}

/**
 * Resuelve la vista unificada de los miembros (hábitos, estados, metas) de un bloque de grupo.
 */
export function resolveGroupMembers(input: GroupMembersInput): ResolvedGroupMemberView[] {
  const habitDayMap = new Map(input.habitDays.map((h) => [h.habit.id, h]));
  const habitSummaryMap = new Map(input.habitSummaries.map((h) => [h.habit.id, h]));
  const stateDayMap = new Map(input.stateDays.map((s) => [s.state.id, s]));
  const stateSeriesMap = new Map(input.stateSeries.map((s) => [s.state.id, s]));
  const goalMap = new Map(input.goals.map((g) => [g.goal.id, g]));

  const views: ResolvedGroupMemberView[] = [];
  for (const member of input.members) {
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
      const pct =
        def.modality === 'BOOLEAN'
          ? completed
            ? 100
            : 0
          : Math.min(100, Math.round((val / threshold) * 100));
      views.push({
        key: `habit:${def.id}`,
        entityType: 'habit',
        entityId: def.id,
        icon: 'habits',
        name: def.name,
        metricText:
          def.modality === 'BOOLEAN'
            ? completed
              ? '✓'
              : `${summary?.currentStreak ?? 0}d`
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
      const pct =
        value === null
          ? 0
          : Math.max(0, Math.min(100, Math.round(((value - def.minScale) / span) * 100)));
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
}
