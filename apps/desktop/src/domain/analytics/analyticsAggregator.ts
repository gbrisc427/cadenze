import type {
  GoalDefinition,
  GoalWithProgress,
  GraphEdge,
  GraphNode,
  HabitAnalyticsSummary,
  HabitDefinition,
  HeatmapCell,
  JournalMonthlyIndex,
  LinkedGoalSummary,
  RelationshipGraphResult,
  StateAnalyticsPoint,
  StateAnalyticsSeries,
  StateDefinition,
  StateMonthlyBucket,
} from '@cadenze/shared';
import { computeMonthlyStateStats } from '../state/stateRules';

export interface HabitDateEntry {
  completed: boolean;
  value: number;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function getDaysInMonthUtc(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2026, m ?? 1, 0)).getUTCDate();
}

/**
 * Suma dias en calendario UTC evitando desfases por horario de verano.
 */
export function addDaysUtc(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function enumerateDateRangeUtc(startDate: string, endDate: string): string[] {
  const result: string[] = [];
  let cursor = startDate;
  while (cursor <= endDate) {
    result.push(cursor);
    cursor = addDaysUtc(cursor, 1);
  }
  return result;
}

function computeHeatmapLevel(habit: HabitDefinition, entry: HabitDateEntry | undefined): number {
  if (!entry || (!entry.completed && entry.value <= 0)) {
    return 0;
  }

  if (habit.modality === 'BOOLEAN') {
    return entry.completed ? 4 : 0;
  }

  const ratio = entry.value / Math.max(1, habit.targetThreshold);
  if (ratio >= 1.5) return 4;
  if (ratio >= 1 || entry.completed) return 3;
  if (ratio >= 0.5) return 2;
  return 1;
}

function buildHeatmapRange(
  habit: HabitDefinition,
  entriesByDate: ReadonlyMap<string, HabitDateEntry>,
  startDate: string,
  endDate: string,
): HeatmapCell[] {
  return enumerateDateRangeUtc(startDate, endDate).map((date) => {
    const entry = entriesByDate.get(date);
    return {
      date,
      completed: entry?.completed ?? false,
      value: entry?.value ?? 0,
      level: computeHeatmapLevel(habit, entry),
    };
  });
}

function computeExpectedDaysInWindow(habit: HabitDefinition, windowDays: number): number {
  if (habit.recurrence === 'DAILY') {
    return windowDays;
  }
  if (habit.recurrence === 'WEEKLY') {
    return Math.max(1, Math.min(windowDays, Math.round((habit.targetThreshold * windowDays) / 7)));
  }
  return Math.max(1, Math.round((habit.targetThreshold * windowDays) / 30));
}

/**
 * Calcula rachas multi-mes, consistencia de 30 dias y matrices mensual/anual de calor (TF-I5-03).
 */
export function computeHabitAnalyticsSummary(
  habit: HabitDefinition,
  entriesByDate: ReadonlyMap<string, HabitDateEntry>,
  year: number,
  month: string,
  today: string,
): HabitAnalyticsSummary {
  const completedDates = new Set<string>();
  for (const [date, entry] of entriesByDate.entries()) {
    if (entry.completed && date <= today) {
      completedDates.add(date);
    }
  }

  const sortedCompleted = Array.from(completedDates).sort((a, b) => a.localeCompare(b));
  let maxStreak = 0;
  let running = 0;
  let previousDate: string | null = null;

  for (const date of sortedCompleted) {
    if (previousDate !== null && addDaysUtc(previousDate, 1) === date) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > maxStreak) {
      maxStreak = running;
    }
    previousDate = date;
  }

  let currentStreak = 0;
  let cursor = today;
  // Mantiene viva la racha si hoy aun no se registra pero ayer si se completo.
  if (!completedDates.has(cursor) && completedDates.has(addDaysUtc(cursor, -1))) {
    cursor = addDaysUtc(cursor, -1);
  }
  while (completedDates.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysUtc(cursor, -1);
  }

  const windowStart = addDaysUtc(today, -29);
  let completedInWindow = 0;
  for (const date of completedDates) {
    if (date >= windowStart && date <= today) {
      completedInWindow += 1;
    }
  }
  const expectedInWindow = computeExpectedDaysInWindow(habit, 30);
  const consistencyRate = Math.min(
    100,
    Math.round((completedInWindow / Math.max(1, expectedInWindow)) * 1000) / 10,
  );

  const monthLastDay = pad2(getDaysInMonthUtc(month));
  const monthlyHeatmap = buildHeatmapRange(
    habit,
    entriesByDate,
    `${month}-01`,
    `${month}-${monthLastDay}`,
  );
  const annualHeatmap = buildHeatmapRange(habit, entriesByDate, `${year}-01-01`, `${year}-12-31`);

  const allEntries: HeatmapCell[] = Array.from(entriesByDate.entries())
    .filter(([date]) => date <= today)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, entry]) => ({
      date,
      completed: entry.completed,
      value: entry.value,
      level: computeHeatmapLevel(habit, entry),
    }));

  return {
    habit,
    currentStreak,
    maxStreak,
    totalCompletedDays: completedDates.size,
    consistencyRate,
    monthlyHeatmap,
    annualHeatmap,
    allEntries,
  };
}

/**
 * Construye la serie historica de un estado preservando estrictamente `null` frente a `0`.
 */
export function computeStateAnalyticsSeries(
  state: StateDefinition,
  buckets: ReadonlyArray<StateMonthlyBucket>,
  linkedGoals: ReadonlyArray<GoalWithProgress>,
): StateAnalyticsSeries {
  const points: StateAnalyticsPoint[] = [];

  for (const bucket of buckets) {
    const record = bucket.states[state.id];
    if (!record) continue;
    for (const entry of record.entries) {
      points.push({
        date: `${bucket.month}-${pad2(entry.day)}`,
        value: entry.value,
      });
    }
  }

  points.sort((a, b) => a.date.localeCompare(b.date));

  const linkedSummaries: LinkedGoalSummary[] = linkedGoals
    .filter((item) => item.goal.linkedStateId === state.id)
    .map((item) => ({
      id: item.goal.id,
      title: item.goal.title,
      status: item.goal.status,
      overallProgress: item.overallProgress,
    }));

  return {
    state,
    points,
    overallStats: computeMonthlyStateStats(points, state.decimalPlaces ?? 0),
    linkedGoals: linkedSummaries,
  };
}

export interface BuildRelationshipGraphInput {
  habits: ReadonlyArray<HabitDefinition>;
  states: ReadonlyArray<StateDefinition>;
  goals: ReadonlyArray<GoalDefinition>;
  journalIndices: ReadonlyArray<JournalMonthlyIndex>;
}

/**
 * Construye el grafo de nodos y aristas conectando Habitos, Estados, Metas, Diarios y #tags (RF-VIN-01).
 */
export function buildRelationshipGraph(
  input: BuildRelationshipGraphInput,
): RelationshipGraphResult {
  const nodesMap = new Map<string, GraphNode>();
  const edgesMap = new Map<string, GraphEdge>();

  const habitIds = new Set<string>();
  const stateIds = new Set<string>();
  const goalIds = new Set<string>();

  const addEdge = (source: string, target: string, kind: GraphEdge['kind']): void => {
    const id = `${kind}:${source}->${target}`;
    if (!edgesMap.has(id)) {
      edgesMap.set(id, { id, source, target, kind });
    }
  };

  for (const habit of input.habits) {
    habitIds.add(habit.id);
    const id = `habit:${habit.id}`;
    nodesMap.set(id, {
      id,
      entityId: habit.id,
      type: 'habit',
      label: habit.name,
      subtitle: habit.modality,
      archived: habit.archived,
    });
  }

  for (const state of input.states) {
    stateIds.add(state.id);
    const id = `state:${state.id}`;
    nodesMap.set(id, {
      id,
      entityId: state.id,
      type: 'state',
      label: state.name,
      subtitle: `${state.minScale}–${state.maxScale}${state.unit ? ` ${state.unit}` : ''}`,
      archived: state.archived,
    });
  }

  for (const goal of input.goals) {
    goalIds.add(goal.id);
    const id = `goal:${goal.id}`;
    nodesMap.set(id, {
      id,
      entityId: goal.id,
      type: 'goal',
      label: goal.title,
      subtitle: goal.computationType,
      status: goal.status,
    });

    if (goal.linkedHabitId && habitIds.has(goal.linkedHabitId)) {
      addEdge(id, `habit:${goal.linkedHabitId}`, 'goal_link');
    }
    if (goal.linkedStateId && stateIds.has(goal.linkedStateId)) {
      addEdge(id, `state:${goal.linkedStateId}`, 'goal_link');
    }
  }

  for (const index of input.journalIndices) {
    for (const [date, dayEntry] of Object.entries(index.days)) {
      if (dayEntry.sections.length === 0) continue;

      const journalNodeId = `journal:${date}`;
      const firstTitle = dayEntry.sections.find((s) => s.title.trim().length > 0)?.title;
      nodesMap.set(journalNodeId, {
        id: journalNodeId,
        entityId: date,
        type: 'journal',
        label: date,
        subtitle: firstTitle || `${dayEntry.sections.length} sec.`,
      });

      for (const section of dayEntry.sections) {
        for (const rawTag of section.tags) {
          const normalized = rawTag.replace(/^#/, '').trim().toLowerCase();
          if (!normalized) continue;

          const tagNodeId = `tag:${normalized}`;
          if (!nodesMap.has(tagNodeId)) {
            nodesMap.set(tagNodeId, {
              id: tagNodeId,
              entityId: normalized,
              type: 'tag',
              label: `#${normalized}`,
            });
          }
          addEdge(journalNodeId, tagNodeId, 'tag');
        }

        for (const habitId of section.linkedHabitIds) {
          if (habitIds.has(habitId)) {
            addEdge(journalNodeId, `habit:${habitId}`, 'reference');
          }
        }
        for (const stateId of section.linkedStateIds) {
          if (stateIds.has(stateId)) {
            addEdge(journalNodeId, `state:${stateId}`, 'reference');
          }
        }
        for (const goalId of section.linkedGoalIds) {
          if (goalIds.has(goalId)) {
            addEdge(journalNodeId, `goal:${goalId}`, 'reference');
          }
        }
      }
    }
  }

  return {
    nodes: Array.from(nodesMap.values()),
    edges: Array.from(edgesMap.values()),
  };
}
