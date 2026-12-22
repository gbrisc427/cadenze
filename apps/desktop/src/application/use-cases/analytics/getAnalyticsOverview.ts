import type {
  AnalyticsOverviewRequest,
  AnalyticsOverviewResult,
  GoalsAnalyticsSummary,
} from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import {
  computeHabitAnalyticsSummary,
  computeStateAnalyticsSeries,
  type HabitDateEntry,
} from '../../../domain/analytics/analyticsAggregator';
import {
  getTodayDateKey,
  hydrateGoalWithData,
  readAllHabitBuckets,
  readAllStateBuckets,
  requireActiveVaultPath,
} from '../goal/helpers';

function pad2(day: number): string {
  return String(day).padStart(2, '0');
}

export async function getAnalyticsOverview(
  request: AnalyticsOverviewRequest,
  appStatePort: AppStatePort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  goalRepo: GoalRepositoryPort,
  now: Date = new Date(),
): Promise<AnalyticsOverviewResult> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const today = getTodayDateKey(now);
  const month = request?.month ?? today.slice(0, 7);
  const year = request?.year ?? Number(month.slice(0, 4));

  const [habits, states, goals, habitBuckets, stateBuckets] = await Promise.all([
    habitRepo.readHabits(vaultRoot),
    stateRepo.readStates(vaultRoot),
    goalRepo.readGoals(vaultRoot),
    readAllHabitBuckets(vaultRoot, habitRepo),
    readAllStateBuckets(vaultRoot, stateRepo),
  ]);

  const habitEntriesById = new Map<string, Map<string, HabitDateEntry>>();
  for (const bucket of habitBuckets) {
    for (const [habitId, record] of Object.entries(bucket.habits)) {
      let map = habitEntriesById.get(habitId);
      if (!map) {
        map = new Map<string, HabitDateEntry>();
        habitEntriesById.set(habitId, map);
      }
      for (const entry of record.entries) {
        map.set(`${bucket.month}-${pad2(entry.day)}`, {
          completed: entry.completed,
          value: entry.value,
        });
      }
    }
  }

  const hydratedGoals = goals.map((goal) =>
    hydrateGoalWithData(goal, { habits, states, habitBuckets, stateBuckets }),
  );

  const habitSummaries = habits.map((habit) =>
    computeHabitAnalyticsSummary(
      habit,
      habitEntriesById.get(habit.id) ?? new Map<string, HabitDateEntry>(),
      year,
      month,
      today,
    ),
  );

  const stateSeries = states.map((state) =>
    computeStateAnalyticsSeries(state, stateBuckets, hydratedGoals),
  );

  const activeGoals = hydratedGoals.filter((item) => item.goal.status === 'ACTIVE');
  const goalsSummary: GoalsAnalyticsSummary = {
    total: hydratedGoals.length,
    draft: hydratedGoals.filter((item) => item.goal.status === 'DRAFT').length,
    active: activeGoals.length,
    completed: hydratedGoals.filter((item) => item.goal.status === 'COMPLETED').length,
    abandoned: hydratedGoals.filter((item) => item.goal.status === 'ABANDONED').length,
    averageActiveProgress:
      activeGoals.length === 0
        ? 0
        : Math.round(
            (activeGoals.reduce((acc, g) => acc + g.overallProgress, 0) / activeGoals.length) *
              10,
          ) / 10,
  };

  return {
    year,
    month,
    habits: habitSummaries,
    states: stateSeries,
    goalsSummary,
  };
}
