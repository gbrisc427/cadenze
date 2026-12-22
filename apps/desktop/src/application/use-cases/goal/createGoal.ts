import { randomUUID } from 'node:crypto';
import type { GoalCreateRequest, GoalDefinition, GoalWithProgress } from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import {
  assertGoalComputationConfigValid,
  assertGoalDatesValid,
} from '../../../domain/goal/goalRules';
import { getTodayDateKey, hydrateGoals, requireActiveVaultPath } from './helpers';

export async function createGoal(
  request: GoalCreateRequest,
  appStatePort: AppStatePort,
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  now: Date = new Date(),
): Promise<GoalWithProgress> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const startDate = request.startDate ?? getTodayDateKey(now);
  assertGoalDatesValid(startDate, request.deadline);

  const [habits, states, existingGoals] = await Promise.all([
    habitRepo.readHabits(vaultRoot),
    stateRepo.readStates(vaultRoot),
    goalRepo.readGoals(vaultRoot),
  ]);

  const linkedHabit =
    request.computationType === 'HABIT_ACCUMULATION' && request.linkedHabitId
      ? habits.find((h) => h.id === request.linkedHabitId)
      : undefined;
  const linkedState =
    request.computationType === 'STATE_TRACKING' && request.linkedStateId
      ? states.find((s) => s.id === request.linkedStateId)
      : undefined;

  assertGoalComputationConfigValid({
    computationType: request.computationType,
    targetMetricValue: request.targetMetricValue,
    linkedHabit,
    linkedState,
  });

  const newGoal: GoalDefinition = {
    id: randomUUID(),
    title: request.title.trim(),
    ...(request.description ? { description: request.description.trim() } : {}),
    status: request.status,
    computationType: request.computationType,
    startDate,
    deadline: request.deadline,
    milestones:
      request.computationType === 'MILESTONES'
        ? request.milestones.map((m) => ({
            id: m.id ?? randomUUID(),
            title: m.title.trim(),
            completed: m.completed ?? false,
          }))
        : [],
    ...(request.computationType === 'HABIT_ACCUMULATION' && linkedHabit
      ? { linkedHabitId: linkedHabit.id, targetMetricValue: request.targetMetricValue }
      : {}),
    ...(request.computationType === 'STATE_TRACKING' && linkedState
      ? {
          linkedStateId: linkedState.id,
          targetMetricValue: request.targetMetricValue,
          targetDirection: request.targetDirection ?? 'AT_LEAST',
        }
      : {}),
    targetDirection: request.targetDirection ?? 'AT_LEAST',
    createdAt: now.toISOString(),
  };

  await goalRepo.writeGoals(vaultRoot, [...existingGoals, newGoal]);
  const [hydrated] = await hydrateGoals(vaultRoot, [newGoal], habitRepo, stateRepo);
  return hydrated!;
}
