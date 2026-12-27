import type { GoalCreateRequest, GoalDefinition, GoalWithProgress } from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  IdGeneratorPort,
  StateRepositoryPort,
} from '../../ports';
import {
  assertGoalComputationConfigValid,
  assertGoalDatesValid,
  getGoalPeriodBounds,
  resolveGoalAutoStatus,
} from '../../../domain/goal/goalRules';
import { resolveNextUuid } from '../../shared/idFallback';
import { getTodayDateKey, hydrateGoals, requireActiveVaultPath } from './helpers';

export async function createGoal(
  request: GoalCreateRequest,
  appStatePort: AppStatePort,
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  now: Date = new Date(),
  idGenerator?: IdGeneratorPort,
): Promise<GoalWithProgress> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const todayKey = getTodayDateKey(now);
  const startDate = request.startDate ?? todayKey;
  const recurrence = request.recurrence ?? 'NONE';
  const deadline = recurrence === 'NONE' ? request.deadline : (request.deadline || undefined);
  assertGoalDatesValid(startDate, deadline, recurrence);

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

  const mappedMilestones =
    request.computationType === 'MILESTONES'
      ? request.milestones.map((m) => ({
          id: m.id ?? resolveNextUuid(idGenerator),
          title: m.title.trim(),
          completed: recurrence === 'NONE' ? (m.completed ?? false) : false,
        }))
      : [];

  const milestonePeriodCompletions: Record<string, string[]> = {};
  if (recurrence !== 'NONE' && request.computationType === 'MILESTONES') {
    const initialDone = request.milestones
      .map((m, idx) => (m.completed ? mappedMilestones[idx]?.id : null))
      .filter((id): id is string => Boolean(id));
    if (initialDone.length > 0) {
      const periodKey = getGoalPeriodBounds(recurrence, todayKey).periodKey;
      milestonePeriodCompletions[periodKey] = initialDone;
    }
  }

  const newGoal: GoalDefinition = {
    id: resolveNextUuid(idGenerator),
    title: request.title.trim(),
    ...(request.description ? { description: request.description.trim() } : {}),
    status: request.status,
    recurrence,
    computationType: request.computationType,
    startDate,
    ...(deadline ? { deadline } : {}),
    milestones: mappedMilestones,
    milestonePeriodCompletions,
    ...(request.computationType === 'HABIT_ACCUMULATION' && linkedHabit
      ? { linkedHabitId: linkedHabit.id, targetMetricValue: request.targetMetricValue }
      : {}),
    ...(request.computationType === 'STATE_TRACKING' && linkedState
      ? {
          linkedStateId: linkedState.id,
          targetMetricValue: request.targetMetricValue,
        }
      : {}),
    targetDirection: request.targetDirection ?? 'AT_LEAST',
    createdAt: now.toISOString(),
  };

  const [hydrated] = await hydrateGoals(vaultRoot, [newGoal], habitRepo, stateRepo, todayKey);
  const nextStatus = resolveGoalAutoStatus(newGoal, hydrated!.overallProgress);
  const finalGoal = nextStatus !== newGoal.status ? { ...newGoal, status: nextStatus } : newGoal;

  await goalRepo.writeGoals(vaultRoot, [...existingGoals, finalGoal]);
  return {
    ...hydrated!,
    goal: { ...hydrated!.goal, status: finalGoal.status },
  };
}
