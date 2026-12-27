import {
  GoalCreateRequestSchema,
  GoalIdRequestSchema,
  GoalListRequestSchema,
  GoalToggleMilestoneRequestSchema,
  GoalTransitionStatusRequestSchema,
  GoalUpdateRequestSchema,
  IPC_CHANNELS,
} from '@cadenze/shared';
import { createGoal } from '../../application/use-cases/goal/createGoal';
import { deleteGoal } from '../../application/use-cases/goal/deleteGoal';
import { listGoals } from '../../application/use-cases/goal/listGoals';
import { toggleGoalMilestone } from '../../application/use-cases/goal/toggleGoalMilestone';
import { transitionGoalStatus } from '../../application/use-cases/goal/transitionGoalStatus';
import { updateGoal } from '../../application/use-cases/goal/updateGoal';
import type { DesktopPorts } from '../../compositionRoot';
import { registerValidatedIpcHandler } from './ipcHelper';

export function registerGoalIpcHandlers(ports: DesktopPorts): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.GOAL_LIST,
    GoalListRequestSchema,
    (payload) =>
      listGoals(
        payload,
        ports.appStatePort,
        ports.goalRepo,
        ports.habitRepo,
        ports.stateRepo,
        ports.clock.todayDateKey(),
      ),
    { defaultPayload: {} },
  );

  registerValidatedIpcHandler(IPC_CHANNELS.GOAL_CREATE, GoalCreateRequestSchema, (payload) =>
    createGoal(
      payload,
      ports.appStatePort,
      ports.goalRepo,
      ports.habitRepo,
      ports.stateRepo,
      ports.clock.now(),
      ports.idGenerator,
    ),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.GOAL_UPDATE, GoalUpdateRequestSchema, (payload) =>
    updateGoal(
      payload,
      ports.appStatePort,
      ports.goalRepo,
      ports.habitRepo,
      ports.stateRepo,
      ports.idGenerator,
    ),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.GOAL_TRANSITION_STATUS,
    GoalTransitionStatusRequestSchema,
    (payload) =>
      transitionGoalStatus(
        payload,
        ports.appStatePort,
        ports.goalRepo,
        ports.habitRepo,
        ports.stateRepo,
      ),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.GOAL_TOGGLE_MILESTONE,
    GoalToggleMilestoneRequestSchema,
    (payload) =>
      toggleGoalMilestone(
        payload,
        ports.appStatePort,
        ports.goalRepo,
        ports.habitRepo,
        ports.stateRepo,
      ),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.GOAL_DELETE, GoalIdRequestSchema, (payload) =>
    deleteGoal(payload, ports.appStatePort, ports.goalRepo),
  );
}
