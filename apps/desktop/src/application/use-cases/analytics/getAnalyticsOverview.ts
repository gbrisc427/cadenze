import type { AnalyticsOverviewRequest, AnalyticsOverviewResult } from '@cadenze/shared';
import {
  computeGoalsAnalyticsSummary,
  computeHabitAnalyticsSummary,
  computeStateAnalyticsSeries,
  type HabitDateEntry,
} from '../../../domain/analytics/analyticsAggregator';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import {
  indexHabitBucketsByDate,
  loadAllHabitBuckets,
  loadAllStateBuckets,
} from '../../shared/bucketLoader';
import { requireActiveVaultPath } from '../../shared/vaultSession';
import { getTodayDateKey, hydrateGoalWithData } from '../goal/helpers';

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
    loadAllHabitBuckets(vaultRoot, habitRepo),
    loadAllStateBuckets(vaultRoot, stateRepo),
  ]);

  const habitEntriesById = indexHabitBucketsByDate(habitBuckets);

  const hydratedGoals = goals.map((goal) =>
    hydrateGoalWithData(goal, { habits, states, habitBuckets, stateBuckets }, today),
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

  const goalsSummary = computeGoalsAnalyticsSummary(hydratedGoals);

  return {
    year,
    month,
    habits: habitSummaries,
    states: stateSeries,
    goalsSummary,
  };
}
