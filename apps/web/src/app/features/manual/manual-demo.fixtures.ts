import {
  addDaysUtc,
  formatLocalDateKey,
  type GoalStatus,
  type GoalWithProgress,
  type HabitAnalyticsSummary,
  type HabitDayItem,
  type HabitDefinition,
  type HeatmapCell,
  type StateAnalyticsSeries,
  type StateDayItem,
  type StateDefinition,
} from '@cadenze/shared';
import type { ActivityRingItem } from '../../shared/ui/activity-rings.component';

function shiftDateKey(base: Date, offsetDays: number): string {
  return addDaysUtc(formatLocalDateKey(base), offsetDays);
}

export function buildDemoRings(labels: {
  habits: string;
  states: string;
  goals: string;
}): ActivityRingItem[] {
  return [
    { label: labels.habits, valueText: '4/5', percent: 80, color: 'var(--brand-series-1)' },
    { label: labels.states, valueText: '3/4', percent: 75, color: 'var(--brand-series-2)' },
    { label: labels.goals, valueText: '67%', percent: 67, color: 'var(--brand-series-3)' },
  ];
}

export function buildDemoBooleanHabit(
  name: string,
  createdIso: string,
): HabitDefinition {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    name,
    modality: 'BOOLEAN',
    recurrence: 'DAILY',
    targetThreshold: 1,
    heatmapRange: 'WEEK',
    archived: false,
    createdAt: createdIso,
  };
}

export function buildDemoBooleanHabitData(
  habit: HabitDefinition,
  now: Date,
  completed: boolean,
): { item: HabitDayItem; summary: HabitAnalyticsSummary } {
  const todayDay = now.getDate();
  const cells: HeatmapCell[] = [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
    const date = shiftDateKey(now, offset);
    const done = offset === 0 ? completed : offset !== -4;
    return { date, completed: done, value: done ? 1 : 0, level: done ? 4 : 0 };
  });

  return {
    item: {
      habit,
      entry: { day: todayDay, completed, value: completed ? 1 : 0 },
      monthlyStats: {
        completedDays: completed ? 11 : 10,
        totalVolume: completed ? 11 : 10,
        adherenceRate: completed ? 82 : 74,
        currentStreak: completed ? 5 : 4,
        maxStreak: 9,
      },
    },
    summary: {
      habit,
      currentStreak: completed ? 5 : 4,
      maxStreak: 9,
      totalCompletedDays: cells.filter((c) => c.completed).length,
      consistencyRate: completed ? 86 : 71,
      monthlyHeatmap: cells,
      annualHeatmap: cells,
      allEntries: cells,
    },
  };
}

export function buildDemoDiscreteHabit(
  name: string,
  unit: string,
  createdIso: string,
): HabitDefinition {
  return {
    id: '00000000-0000-4000-8000-000000000002',
    name,
    modality: 'DISCRETE',
    recurrence: 'DAILY',
    targetThreshold: 8,
    unit,
    heatmapRange: 'WEEK',
    archived: false,
    createdAt: createdIso,
  };
}

export function buildDemoDiscreteHabitData(
  habit: HabitDefinition,
  now: Date,
  rawValue: number,
): { item: HabitDayItem; summary: HabitAnalyticsSummary } {
  const todayDay = now.getDate();
  const val = Math.max(0, rawValue);
  const completed = val >= 8;
  const historyValues = [8, 6, 9, 4, 8, 7, val];
  const cells: HeatmapCell[] = historyValues.map((value, idx) => {
    const date = shiftDateKey(now, idx - 6);
    const ratio = Math.min(1, value / 8);
    const level = value === 0 ? 0 : Math.max(1, Math.min(4, Math.ceil(ratio * 4)));
    return { date, completed: value >= 8, value, level };
  });

  return {
    item: {
      habit,
      entry: { day: todayDay, completed, value: val },
      monthlyStats: {
        completedDays: completed ? 7 : 6,
        totalVolume: 48 + val,
        adherenceRate: completed ? 78 : 65,
        currentStreak: completed ? 3 : 2,
        maxStreak: 6,
      },
    },
    summary: {
      habit,
      currentStreak: val >= 8 ? 3 : 2,
      maxStreak: 6,
      totalCompletedDays: cells.filter((c) => c.completed).length,
      consistencyRate: Math.round((cells.filter((c) => c.completed).length / cells.length) * 100),
      monthlyHeatmap: cells,
      annualHeatmap: cells,
      allEntries: cells,
    },
  };
}

export function buildDemoStateData(
  name: string,
  createdIso: string,
  now: Date,
  currentValue: number | null,
): { item: StateDayItem; series: StateAnalyticsSeries } {
  const state: StateDefinition = {
    id: '00000000-0000-4000-8000-000000000010',
    name,
    minScale: 0,
    maxScale: 10,
    decimalPlaces: 1,
    unit: 'pts',
    chartRange: 'WEEK',
    archived: false,
    createdAt: createdIso,
  };
  const rawValues: Array<number | null> = [8, 6.5, null, 7, 5.5, 8.5, currentValue];
  const points = rawValues.map((value, idx) => ({
    date: shiftDateKey(now, idx - 6),
    value,
  }));
  const numeric = rawValues.filter((v): v is number => v !== null);
  const avg = numeric.length > 0 ? numeric.reduce((a, b) => a + b, 0) / numeric.length : null;
  const stats = {
    recordedDays: numeric.length,
    average: avg !== null ? Math.round(avg * 10) / 10 : null,
    min: numeric.length > 0 ? Math.min(...numeric) : null,
    max: numeric.length > 0 ? Math.max(...numeric) : null,
  };
  return {
    series: { state, points, overallStats: stats, linkedGoals: [] },
    item: { state, entry: { day: now.getDate(), value: currentValue }, monthlyStats: stats },
  };
}

export interface DemoGoalsLabels {
  milestoneTitle: string;
  milestoneDesc: string;
  milestones: readonly string[];
  habitTitle: string;
  habitDesc: string;
  habitEntity: string;
  stateTitle: string;
  stateDesc: string;
  stateEntity: string;
  abandonedTitle: string;
  abandonedDesc: string;
}

export function buildDemoGoalItems(params: {
  labels: DemoGoalsLabels;
  milestoneFlags: readonly boolean[];
  milestoneStatus: GoalStatus;
  habitGoalStatus: GoalStatus;
  stateGoalStatus: GoalStatus;
  abandonedGoalStatus: GoalStatus;
  startBehind: string;
  deadlineAhead: string;
  createdIso: string;
}): GoalWithProgress[] {
  const { labels: sg, milestoneFlags: flags } = params;
  const doneCount = flags.filter(Boolean).length;
  const milestonePct = Math.round((doneCount / Math.max(1, flags.length)) * 100);
  const milestoneStatus: GoalStatus =
    params.milestoneStatus === 'ABANDONED' || params.milestoneStatus === 'DRAFT'
      ? params.milestoneStatus
      : milestonePct >= 100
        ? 'COMPLETED'
        : 'ACTIVE';

  return [
    {
      goal: {
        id: '00000000-0000-4000-8000-000000000101',
        title: sg.milestoneTitle,
        description: sg.milestoneDesc,
        status: milestoneStatus,
        recurrence: 'NONE',
        computationType: 'MILESTONES',
        startDate: params.startBehind,
        deadline: params.deadlineAhead,
        milestones: sg.milestones.map((title, idx) => ({
          id: `00000000-0000-4000-8000-00000000020${idx}`,
          title,
          completed: Boolean(flags[idx]),
        })),
        milestonePeriodCompletions: {},
        targetDirection: 'AT_LEAST',
        createdAt: params.createdIso,
      },
      overallProgress: milestonePct,
      currentMetricValue: doneCount,
      targetMetricValue: flags.length,
      completedMilestones: doneCount,
      totalMilestones: flags.length,
      linkedEntityName: null,
      linkedEntityUnit: null,
    },
    {
      goal: {
        id: '00000000-0000-4000-8000-000000000102',
        title: sg.habitTitle,
        description: sg.habitDesc,
        status: params.habitGoalStatus,
        recurrence: 'NONE',
        computationType: 'HABIT_ACCUMULATION',
        startDate: params.startBehind,
        deadline: params.deadlineAhead,
        milestones: [],
        milestonePeriodCompletions: {},
        linkedHabitId: '00000000-0000-4000-8000-000000000001',
        targetMetricValue: 12,
        targetDirection: 'AT_LEAST',
        createdAt: params.createdIso,
      },
      overallProgress: 67,
      currentMetricValue: 8,
      targetMetricValue: 12,
      completedMilestones: 0,
      totalMilestones: 0,
      linkedEntityName: sg.habitEntity,
      linkedEntityUnit: '',
    },
    {
      goal: {
        id: '00000000-0000-4000-8000-000000000103',
        title: sg.stateTitle,
        description: sg.stateDesc,
        status: params.stateGoalStatus,
        recurrence: 'NONE',
        computationType: 'STATE_TRACKING',
        startDate: params.startBehind,
        deadline: params.deadlineAhead,
        milestones: [],
        milestonePeriodCompletions: {},
        linkedStateId: '00000000-0000-4000-8000-000000000010',
        targetMetricValue: 7.5,
        targetDirection: 'AT_LEAST',
        createdAt: params.createdIso,
      },
      overallProgress: 84,
      currentMetricValue: 6.3,
      targetMetricValue: 7.5,
      completedMilestones: 0,
      totalMilestones: 0,
      linkedEntityName: sg.stateEntity,
      linkedEntityUnit: 'pts',
    },
    {
      goal: {
        id: '00000000-0000-4000-8000-000000000104',
        title: sg.abandonedTitle,
        description: sg.abandonedDesc,
        status: params.abandonedGoalStatus,
        recurrence: 'NONE',
        computationType: 'MILESTONES',
        startDate: params.startBehind,
        deadline: params.deadlineAhead,
        milestones: [],
        milestonePeriodCompletions: {},
        targetDirection: 'AT_LEAST',
        createdAt: params.createdIso,
      },
      overallProgress: 35,
      currentMetricValue: 1,
      targetMetricValue: 3,
      completedMilestones: 1,
      totalMilestones: 3,
      linkedEntityName: null,
      linkedEntityUnit: null,
    },
  ];
}
