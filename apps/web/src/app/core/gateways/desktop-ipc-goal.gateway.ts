import { Injectable } from '@angular/core';
import type {
  GoalCreateRequest,
  GoalIdRequest,
  GoalListRequest,
  GoalToggleMilestoneRequest,
  GoalTransitionStatusRequest,
  GoalUpdateRequest,
  GoalWithProgress,
} from '@cadenze/shared';
import type { GoalGateway } from './goal.gateway';
import { requireIpcNamespace } from './ipc-bridge.helper';

@Injectable()
export class DesktopIpcGoalGateway implements GoalGateway {
  private get goals() {
    return requireIpcNamespace('goals', 'Metas');
  }

  list(payload?: GoalListRequest): Promise<GoalWithProgress[]> {
    return this.goals.list(payload);
  }

  create(payload: GoalCreateRequest): Promise<GoalWithProgress> {
    return this.goals.create(payload);
  }

  update(payload: GoalUpdateRequest): Promise<GoalWithProgress> {
    return this.goals.update(payload);
  }

  transitionStatus(payload: GoalTransitionStatusRequest): Promise<GoalWithProgress> {
    return this.goals.transitionStatus(payload);
  }

  toggleMilestone(payload: GoalToggleMilestoneRequest): Promise<GoalWithProgress> {
    return this.goals.toggleMilestone(payload);
  }

  delete(payload: GoalIdRequest): Promise<void> {
    return this.goals.delete(payload);
  }
}
