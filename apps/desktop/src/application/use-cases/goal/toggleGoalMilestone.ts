import type { GoalToggleMilestoneRequest, GoalWithProgress } from '@cadenze/shared';
import {
  getGoalPeriodBounds,
  resolveGoalAutoStatus,
} from '../../../domain/goal/goalRules';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import { getTodayDateKey, hydrateGoals, requireActiveVaultPath } from './helpers';

export async function toggleGoalMilestone(
  request: GoalToggleMilestoneRequest,
  appStatePort: AppStatePort,
  goalRepo: GoalRepositoryPort,
  habitRepo: HabitRepositoryPort,
  stateRepo: StateRepositoryPort,
): Promise<GoalWithProgress> {
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const goals = await goalRepo.readGoals(vaultRoot);
  const idx = goals.findIndex((goal) => goal.id === request.goalId);
  if (idx === -1) {
    throw new Error(`GOAL_NOT_FOUND: ${request.goalId}`);
  }

  const current = goals[idx]!;
  const milestoneIdx = current.milestones.findIndex((m) => m.id === request.milestoneId);
  if (milestoneIdx === -1) {
    throw new Error(`MILESTONE_NOT_FOUND: ${request.milestoneId}`);
  }

  const todayKey = getTodayDateKey();
  const recurrence = current.recurrence ?? 'NONE';
  let updated = current;

  if (recurrence === 'NONE') {
    const milestones = current.milestones.map((m, i) =>
      i === milestoneIdx
        ? {
            ...m,
            completed: request.completed !== undefined ? request.completed : !m.completed,
          }
        : m,
    );
    updated = { ...current, milestones };
  } else {
    const currentPeriodKey = getGoalPeriodBounds(recurrence, todayKey).periodKey;
    const prevMap = current.milestonePeriodCompletions ?? {};
    const prevIds = prevMap[currentPeriodKey] ?? [];
    const isCurrentlyDone = prevIds.includes(request.milestoneId);
    const nextDone = request.completed !== undefined ? request.completed : !isCurrentlyDone;
    const nextIds = nextDone
      ? Array.from(new Set([...prevIds, request.milestoneId]))
      : prevIds.filter((id) => id !== request.milestoneId);

    const nextMap = { ...prevMap };
    if (nextIds.length > 0) {
      nextMap[currentPeriodKey] = nextIds;
    } else {
      delete nextMap[currentPeriodKey];
    }

    updated = { ...current, milestonePeriodCompletions: nextMap };
  }

  const [hydrated] = await hydrateGoals(vaultRoot, [updated], habitRepo, stateRepo, todayKey);
  const nextStatus = resolveGoalAutoStatus(updated, hydrated!.overallProgress);
  const finalGoal = nextStatus !== updated.status ? { ...updated, status: nextStatus } : updated;

  const nextGoals = [...goals];
  nextGoals[idx] = finalGoal;
  await goalRepo.writeGoals(vaultRoot, nextGoals);
  return {
    ...hydrated!,
    goal: { ...hydrated!.goal, status: finalGoal.status },
  };
}
