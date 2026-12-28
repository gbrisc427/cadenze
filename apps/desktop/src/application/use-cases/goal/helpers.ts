import {
  formatLocalDateKey,
  pad2,
  type GoalDefinition,
  type GoalStatus,
  type GoalWithProgress,
  type HabitDefinition,
  type HabitMonthlyBucket,
  type StateDefinition,
  type StateMonthlyBucket,
} from '@cadenze/shared';
import {
  computeGoalProgress,
  type GoalComputationHabitEntry,
  type GoalComputationStateEntry,
} from '../../../domain/goal/goalRules';
import type { HabitRepositoryPort, StateRepositoryPort } from '../../ports';
import { loadAllHabitBuckets, loadAllStateBuckets } from '../../shared/bucketLoader';
import { requireActiveVaultPath } from '../../shared/vaultSession';

export { requireActiveVaultPath };

export const GOAL_STATUS_ORDER: Record<GoalStatus, number> = {
  ACTIVE: 0,
  DRAFT: 1,
  COMPLETED: 2,
  ABANDONED: 3,
};

export function getTodayDateKey(now: Date = new Date()): string {
  return formatLocalDateKey(now);
}

function effectiveGoalDeadline(item: GoalWithProgress): string {
  return item.goal.deadline ?? item.periodProgress?.periodEnd ?? '9999-12-31';
}

export function sortHydratedGoals(items: GoalWithProgress[]): GoalWithProgress[] {
  return [...items].sort((a, b) => {
    const statusDiff = GOAL_STATUS_ORDER[a.goal.status] - GOAL_STATUS_ORDER[b.goal.status];
    if (statusDiff !== 0) {
      return statusDiff;
    }
    const deadlineDiff = effectiveGoalDeadline(a).localeCompare(effectiveGoalDeadline(b));
    if (deadlineDiff !== 0) {
      return deadlineDiff;
    }
    return a.goal.title.localeCompare(b.goal.title);
  });
}

function extractHabitEntries(
  habitId: string,
  buckets: ReadonlyArray<HabitMonthlyBucket>,
): GoalComputationHabitEntry[] {
  const entries: GoalComputationHabitEntry[] = [];
  for (const bucket of buckets) {
    const record = bucket.habits[habitId];
    if (!record) continue;
    for (const entry of record.entries) {
      entries.push({
        date: `${bucket.month}-${pad2(entry.day)}`,
        completed: entry.completed,
        value: entry.value,
      });
    }
  }
  return entries;
}

function extractStateEntries(
  stateId: string,
  buckets: ReadonlyArray<StateMonthlyBucket>,
): GoalComputationStateEntry[] {
  const entries: GoalComputationStateEntry[] = [];
  for (const bucket of buckets) {
    const record = bucket.states[stateId];
    if (!record) continue;
    for (const entry of record.entries) {
      entries.push({
        date: `${bucket.month}-${pad2(entry.day)}`,
        value: entry.value,
      });
    }
  }
  return entries;
}

export const readAllHabitBuckets = loadAllHabitBuckets;
export const readAllStateBuckets = loadAllStateBuckets;

export interface HydrateGoalsData {
  habits: ReadonlyArray<HabitDefinition>;
  states: ReadonlyArray<StateDefinition>;
  habitBuckets: ReadonlyArray<HabitMonthlyBucket>;
  stateBuckets: ReadonlyArray<StateMonthlyBucket>;
}

export function hydrateGoalWithData(
  goal: GoalDefinition,
  data: HydrateGoalsData,
  referenceDate?: string,
): GoalWithProgress {
  const refDate = referenceDate ?? getTodayDateKey();
  if (goal.computationType === 'HABIT_ACCUMULATION' && goal.linkedHabitId) {
    const habit = data.habits.find((h) => h.id === goal.linkedHabitId);
    const habitEntries = extractHabitEntries(goal.linkedHabitId, data.habitBuckets);
    return computeGoalProgress(goal, { habit, habitEntries }, refDate);
  }

  if (goal.computationType === 'STATE_TRACKING' && goal.linkedStateId) {
    const state = data.states.find((s) => s.id === goal.linkedStateId);
    const stateEntries = extractStateEntries(goal.linkedStateId, data.stateBuckets);
    return computeGoalProgress(goal, { state, stateEntries }, refDate);
  }

  return computeGoalProgress(goal, {}, refDate);
}

export async function hydrateGoals(
  vaultRoot: string,
  goals: ReadonlyArray<GoalDefinition>,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  referenceDate?: string,
): Promise<GoalWithProgress[]> {
  const needsHabits = goals.some((g) => g.computationType === 'HABIT_ACCUMULATION');
  const needsStates = goals.some((g) => g.computationType === 'STATE_TRACKING');

  const [habits, states, habitBuckets, stateBuckets] = await Promise.all([
    needsHabits ? habitRepo.readHabits(vaultRoot) : Promise.resolve([]),
    needsStates ? stateRepo.readStates(vaultRoot) : Promise.resolve([]),
    needsHabits ? loadAllHabitBuckets(vaultRoot, habitRepo) : Promise.resolve([]),
    needsStates ? loadAllStateBuckets(vaultRoot, stateRepo) : Promise.resolve([]),
  ]);

  const data: HydrateGoalsData = { habits, states, habitBuckets, stateBuckets };
  const refDate = referenceDate ?? getTodayDateKey();
  return goals.map((goal) => hydrateGoalWithData(goal, data, refDate));
}
