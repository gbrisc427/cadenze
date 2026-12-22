import type {
  GoalDefinition,
  GoalStatus,
  GoalWithProgress,
  HabitDefinition,
  HabitMonthlyBucket,
  StateDefinition,
  StateMonthlyBucket,
} from '@cadenze/shared';
import type {
  AppStatePort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import {
  computeGoalProgress,
  type GoalComputationHabitEntry,
  type GoalComputationStateEntry,
} from '../../../domain/goal/goalRules';

export const GOAL_STATUS_ORDER: Record<GoalStatus, number> = {
  ACTIVE: 0,
  DRAFT: 1,
  COMPLETED: 2,
  ABANDONED: 3,
};

export function getTodayDateKey(now: Date = new Date()): string {
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function requireActiveVaultPath(appStatePort: AppStatePort): Promise<string> {
  const state = await appStatePort.readState();
  if (!state.activeVaultPath) {
    throw new Error('NO_ACTIVE_VAULT');
  }
  return state.activeVaultPath;
}

function pad2(day: number): string {
  return String(day).padStart(2, '0');
}

export function sortHydratedGoals(items: GoalWithProgress[]): GoalWithProgress[] {
  return [...items].sort((a, b) => {
    const statusDiff = GOAL_STATUS_ORDER[a.goal.status] - GOAL_STATUS_ORDER[b.goal.status];
    if (statusDiff !== 0) {
      return statusDiff;
    }
    const deadlineDiff = a.goal.deadline.localeCompare(b.goal.deadline);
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

export async function readAllHabitBuckets(
  vaultRoot: string,
  habitRepo: HabitRepositoryPort,
): Promise<HabitMonthlyBucket[]> {
  const months = await habitRepo.listBucketMonths(vaultRoot);
  const buckets: HabitMonthlyBucket[] = [];
  for (const month of months) {
    const bucket = await habitRepo.readMonthlyBucket(vaultRoot, month);
    if (bucket) {
      buckets.push(bucket);
    }
  }
  return buckets;
}

export async function readAllStateBuckets(
  vaultRoot: string,
  stateRepo: StateRepositoryPort,
): Promise<StateMonthlyBucket[]> {
  const months = await stateRepo.listBucketMonths(vaultRoot);
  const buckets: StateMonthlyBucket[] = [];
  for (const month of months) {
    const bucket = await stateRepo.readMonthlyBucket(vaultRoot, month);
    if (bucket) {
      buckets.push(bucket);
    }
  }
  return buckets;
}

export interface HydrateGoalsData {
  habits: ReadonlyArray<HabitDefinition>;
  states: ReadonlyArray<StateDefinition>;
  habitBuckets: ReadonlyArray<HabitMonthlyBucket>;
  stateBuckets: ReadonlyArray<StateMonthlyBucket>;
}

export function hydrateGoalWithData(
  goal: GoalDefinition,
  data: HydrateGoalsData,
): GoalWithProgress {
  if (goal.computationType === 'HABIT_ACCUMULATION' && goal.linkedHabitId) {
    const habit = data.habits.find((h) => h.id === goal.linkedHabitId);
    const habitEntries = extractHabitEntries(goal.linkedHabitId, data.habitBuckets);
    return computeGoalProgress(goal, { habit, habitEntries });
  }

  if (goal.computationType === 'STATE_TRACKING' && goal.linkedStateId) {
    const state = data.states.find((s) => s.id === goal.linkedStateId);
    const stateEntries = extractStateEntries(goal.linkedStateId, data.stateBuckets);
    return computeGoalProgress(goal, { state, stateEntries });
  }

  return computeGoalProgress(goal);
}

export async function hydrateGoals(
  vaultRoot: string,
  goals: ReadonlyArray<GoalDefinition>,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
): Promise<GoalWithProgress[]> {
  const needsHabits = goals.some((g) => g.computationType === 'HABIT_ACCUMULATION');
  const needsStates = goals.some((g) => g.computationType === 'STATE_TRACKING');

  const [habits, states, habitBuckets, stateBuckets] = await Promise.all([
    needsHabits ? habitRepo.readHabits(vaultRoot) : Promise.resolve([]),
    needsStates ? stateRepo.readStates(vaultRoot) : Promise.resolve([]),
    needsHabits ? readAllHabitBuckets(vaultRoot, habitRepo) : Promise.resolve([]),
    needsStates ? readAllStateBuckets(vaultRoot, stateRepo) : Promise.resolve([]),
  ]);

  const data: HydrateGoalsData = { habits, states, habitBuckets, stateBuckets };
  return goals.map((goal) => hydrateGoalWithData(goal, data));
}
