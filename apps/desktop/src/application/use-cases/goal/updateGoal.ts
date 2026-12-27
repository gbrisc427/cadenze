import type { GoalDefinition, GoalUpdateRequest, GoalWithProgress } from '@cadenze/shared';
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
  resolveGoalAutoStatus,
} from '../../../domain/goal/goalRules';
import { resolveNextUuid } from '../../shared/idFallback';
import { hydrateGoals, requireActiveVaultPath } from './helpers';

export async function updateGoal(
  request: GoalUpdateRequest,
  appStatePort: AppStatePort,
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
  idGenerator?: IdGeneratorPort,
): Promise<GoalWithProgress> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const [existingGoals, habits, states] = await Promise.all([
    goalRepo.readGoals(vaultRoot),
    habitRepo.readHabits(vaultRoot),
    stateRepo.readStates(vaultRoot),
  ]);

  const idx = existingGoals.findIndex((goal) => goal.id === request.id);
  if (idx === -1) {
    throw new Error(`GOAL_NOT_FOUND: ${request.id}`);
  }

  const current = existingGoals[idx]!;
  const recurrence = request.recurrence ?? current.recurrence ?? 'NONE';
  const computationType = request.computationType ?? current.computationType;
  const startDate = request.startDate ?? current.startDate;
  const deadline =
    request.deadline === null
      ? undefined
      : (request.deadline ?? current.deadline);
  assertGoalDatesValid(startDate, deadline, recurrence);

  const nextLinkedHabitId =
    request.linkedHabitId === null
      ? undefined
      : (request.linkedHabitId ?? current.linkedHabitId);
  const nextLinkedStateId =
    request.linkedStateId === null
      ? undefined
      : (request.linkedStateId ?? current.linkedStateId);
  const nextTargetMetricValue =
    request.targetMetricValue === null
      ? undefined
      : (request.targetMetricValue ?? current.targetMetricValue);
  const nextTargetDirection = request.targetDirection ?? current.targetDirection ?? 'AT_LEAST';

  const linkedHabit =
    computationType === 'HABIT_ACCUMULATION' && nextLinkedHabitId
      ? habits.find((h) => h.id === nextLinkedHabitId)
      : undefined;
  const linkedState =
    computationType === 'STATE_TRACKING' && nextLinkedStateId
      ? states.find((s) => s.id === nextLinkedStateId)
      : undefined;

  assertGoalComputationConfigValid({
    computationType,
    targetMetricValue: nextTargetMetricValue,
    linkedHabit,
    linkedState,
  });

  const nextDescription =
    request.description === null
      ? undefined
      : (request.description !== undefined ? request.description.trim() : current.description);

  const nextMilestones =
    computationType === 'MILESTONES'
      ? (request.milestones ?? current.milestones).map((m) => ({
          id: m.id ?? resolveNextUuid(idGenerator),
          title: m.title.trim(),
          completed: recurrence === 'NONE' ? (m.completed ?? false) : false,
        }))
      : [];

  const validMilestoneIds = new Set(nextMilestones.map((m) => m.id));
  const nextMilestonePeriodCompletions: Record<string, string[]> = {};
  if (computationType === 'MILESTONES') {
    for (const [periodKey, ids] of Object.entries(current.milestonePeriodCompletions ?? {})) {
      const pruned = ids.filter((id) => validMilestoneIds.has(id));
      if (pruned.length > 0) {
        nextMilestonePeriodCompletions[periodKey] = pruned;
      }
    }
  }

  const updated: GoalDefinition = {
    id: current.id,
    title: request.title !== undefined ? request.title.trim() : current.title,
    ...(nextDescription ? { description: nextDescription } : {}),
    status: current.status,
    recurrence,
    computationType,
    startDate,
    ...(deadline ? { deadline } : {}),
    milestones: nextMilestones,
    milestonePeriodCompletions: nextMilestonePeriodCompletions,
    ...(computationType === 'HABIT_ACCUMULATION' && linkedHabit
      ? { linkedHabitId: linkedHabit.id, targetMetricValue: nextTargetMetricValue }
      : {}),
    ...(computationType === 'STATE_TRACKING' && linkedState
      ? { linkedStateId: linkedState.id, targetMetricValue: nextTargetMetricValue }
      : {}),
    targetDirection: nextTargetDirection,
    createdAt: current.createdAt,
  };

  const [hydrated] = await hydrateGoals(vaultRoot, [updated], habitRepo, stateRepo);
  const nextStatus = resolveGoalAutoStatus(updated, hydrated!.overallProgress);
  const finalGoal = nextStatus !== updated.status ? { ...updated, status: nextStatus } : updated;

  const nextGoals = [...existingGoals];
  nextGoals[idx] = finalGoal;
  await goalRepo.writeGoals(vaultRoot, nextGoals);

  return {
    ...hydrated!,
    goal: { ...hydrated!.goal, status: finalGoal.status },
  };
}
