import { InjectionToken } from '@angular/core';
import type {
  GoalCreateRequest,
  GoalIdRequest,
  GoalListRequest,
  GoalToggleMilestoneRequest,
  GoalTransitionStatusRequest,
  GoalUpdateRequest,
  GoalWithProgress,
} from '@cadenze/shared';

export interface GoalGateway {
  list(payload?: GoalListRequest): Promise<GoalWithProgress[]>;
  create(payload: GoalCreateRequest): Promise<GoalWithProgress>;
  update(payload: GoalUpdateRequest): Promise<GoalWithProgress>;
  transitionStatus(payload: GoalTransitionStatusRequest): Promise<GoalWithProgress>;
  toggleMilestone(payload: GoalToggleMilestoneRequest): Promise<GoalWithProgress>;
  delete(payload: GoalIdRequest): Promise<void>;
}

export const GOAL_GATEWAY = new InjectionToken<GoalGateway>('GOAL_GATEWAY');
