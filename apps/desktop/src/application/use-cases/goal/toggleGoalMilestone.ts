import type { GoalToggleMilestoneRequest, GoalWithProgress } from '@cadenze/shared';
import type {
  AppStatePort,
  GoalRepositoryPort,
  HabitRepositoryPort,
  StateRepositoryPort,
} from '../../ports';
import { hydrateGoals, requireActiveVaultPath } from './helpers';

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

  const milestones = current.milestones.map((m, i) =>
    i === milestoneIdx
      ? {
          ...m,
          completed: request.completed !== undefined ? request.completed : !m.completed,
        }
      : m,
  );

  const updated = {
    ...current,
    milestones,
  };

  const nextGoals = [...goals];
  nextGoals[idx] = updated;
  await goalRepo.writeGoals(vaultRoot, nextGoals);

  const [hydrated] = await hydrateGoals(vaultRoot, [updated], habitRepo, stateRepo);
  return hydrated!;
}
