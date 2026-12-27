import { Injectable } from '@angular/core';
import {
  formatLocalDateKey,
  isGoalTransitionAllowed,
  type GoalCreateRequest,
  type GoalIdRequest,
  type GoalListRequest,
  type GoalToggleMilestoneRequest,
  type GoalTransitionStatusRequest,
  type GoalUpdateRequest,
  type GoalWithProgress,
} from '@cadenze/shared';
import type { GoalGateway } from '../goal.gateway';

@Injectable()
export class BrowserMockGoalGateway implements GoalGateway {
  private goals: GoalWithProgress[] = [];

  private computeProgress(item: GoalWithProgress): GoalWithProgress {
    if (item.goal.computationType !== 'MILESTONES') {
      return item;
    }
    const totalMilestones = item.goal.milestones.length;
    const completedMilestones = item.goal.milestones.filter((m) => m.completed).length;
    return {
      ...item,
      completedMilestones,
      totalMilestones,
      currentMetricValue: completedMilestones,
      targetMetricValue: totalMilestones,
      overallProgress:
        totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 1000) / 10 : 0,
    };
  }

  async list(payload?: GoalListRequest): Promise<GoalWithProgress[]> {
    return payload?.status
      ? this.goals.filter((item) => item.goal.status === payload.status)
      : [...this.goals];
  }

  async create(payload: GoalCreateRequest): Promise<GoalWithProgress> {
    const milestones = (payload.milestones ?? []).map((m) => ({
      id: m.id ?? crypto.randomUUID(),
      title: m.title,
      completed: m.completed ?? false,
    }));
    const item = this.computeProgress({
      goal: {
        id: crypto.randomUUID(),
        title: payload.title,
        description: payload.description,
        status: payload.status ?? 'ACTIVE',
        recurrence: payload.recurrence ?? 'NONE',
        computationType: payload.computationType,
        startDate: payload.startDate ?? formatLocalDateKey(new Date()),
        deadline: payload.deadline,
        milestones,
        milestonePeriodCompletions: {},
        linkedHabitId: payload.linkedHabitId,
        linkedStateId: payload.linkedStateId,
        targetMetricValue: payload.targetMetricValue,
        targetDirection: payload.targetDirection ?? 'AT_LEAST',
        createdAt: new Date().toISOString(),
      },
      overallProgress: 0,
      currentMetricValue: null,
      targetMetricValue: payload.targetMetricValue ?? null,
      completedMilestones: 0,
      totalMilestones: milestones.length,
      linkedEntityName: null,
      linkedEntityUnit: null,
    });
    this.goals = [...this.goals, item];
    return item;
  }

  async update(payload: GoalUpdateRequest): Promise<GoalWithProgress> {
    const current = this.goals.find((item) => item.goal.id === payload.id);
    if (!current) throw new Error(`GOAL_NOT_FOUND: ${payload.id}`);
    const nextMilestones = payload.milestones
      ? payload.milestones.map((m) => ({
          id: m.id ?? crypto.randomUUID(),
          title: m.title,
          completed: m.completed ?? false,
        }))
      : current.goal.milestones;
    const updated = this.computeProgress({
      ...current,
      goal: {
        ...current.goal,
        title: payload.title ?? current.goal.title,
        description:
          payload.description === null
            ? undefined
            : (payload.description ?? current.goal.description),
        recurrence: payload.recurrence ?? current.goal.recurrence,
        computationType: payload.computationType ?? current.goal.computationType,
        startDate: payload.startDate ?? current.goal.startDate,
        deadline:
          payload.deadline === null
            ? undefined
            : (payload.deadline ?? current.goal.deadline),
        milestones: nextMilestones,
        linkedHabitId:
          payload.linkedHabitId === null
            ? undefined
            : (payload.linkedHabitId ?? current.goal.linkedHabitId),
        linkedStateId:
          payload.linkedStateId === null
            ? undefined
            : (payload.linkedStateId ?? current.goal.linkedStateId),
        targetMetricValue:
          payload.targetMetricValue === null
            ? undefined
            : (payload.targetMetricValue ?? current.goal.targetMetricValue),
        targetDirection: payload.targetDirection ?? current.goal.targetDirection,
      },
    });
    this.goals = this.goals.map((item) => (item.goal.id === updated.goal.id ? updated : item));
    return updated;
  }

  async transitionStatus(payload: GoalTransitionStatusRequest): Promise<GoalWithProgress> {
    const current = this.goals.find((item) => item.goal.id === payload.id);
    if (!current) throw new Error(`GOAL_NOT_FOUND: ${payload.id}`);
    if (!isGoalTransitionAllowed(current.goal.status, payload.nextStatus, current.overallProgress)) {
      throw new Error(`INVALID_GOAL_TRANSITION: ${current.goal.status} -> ${payload.nextStatus}`);
    }
    const updated: GoalWithProgress = {
      ...current,
      goal: { ...current.goal, status: payload.nextStatus },
    };
    this.goals = this.goals.map((item) => (item.goal.id === updated.goal.id ? updated : item));
    return updated;
  }

  async toggleMilestone(payload: GoalToggleMilestoneRequest): Promise<GoalWithProgress> {
    const current = this.goals.find((item) => item.goal.id === payload.goalId);
    if (!current) throw new Error(`GOAL_NOT_FOUND: ${payload.goalId}`);
    const milestones = current.goal.milestones.map((m) =>
      m.id === payload.milestoneId
        ? { ...m, completed: payload.completed !== undefined ? payload.completed : !m.completed }
        : m,
    );
    const updated = this.computeProgress({
      ...current,
      goal: { ...current.goal, milestones },
    });
    this.goals = this.goals.map((item) => (item.goal.id === updated.goal.id ? updated : item));
    return updated;
  }

  async delete(payload: GoalIdRequest): Promise<void> {
    this.goals = this.goals.filter((item) => item.goal.id !== payload.id);
  }
}
