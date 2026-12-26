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

@Injectable()
export class DesktopIpcGoalGateway implements GoalGateway {
  private goals: GoalWithProgress[] = [];

  private ensureIpcReady(): void {
    if (window.cadenzeApi && !window.cadenzeApi.goals) {
      throw new Error(
        'ELECTRON_RESTART_REQUIRED: Reinicia npm run dev para cargar los canales IPC de Metas.',
      );
    }
  }

  async list(payload?: GoalListRequest): Promise<GoalWithProgress[]> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.goals) {
      return window.cadenzeApi.goals.list(payload);
    }
    return payload?.status
      ? this.goals.filter((item) => item.goal.status === payload.status)
      : [...this.goals];
  }

  async create(payload: GoalCreateRequest): Promise<GoalWithProgress> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.goals) {
      return window.cadenzeApi.goals.create(payload);
    }
    const milestones = (payload.milestones ?? []).map((m) => ({
      id: m.id ?? crypto.randomUUID(),
      title: m.title,
      completed: m.completed ?? false,
    }));
    const completedMilestones = milestones.filter((m) => m.completed).length;
    const item: GoalWithProgress = {
      goal: {
        id: crypto.randomUUID(),
        title: payload.title,
        description: payload.description,
        status: payload.status ?? 'ACTIVE',
        recurrence: payload.recurrence ?? 'NONE',
        computationType: payload.computationType,
        startDate: payload.startDate ?? new Date().toISOString().slice(0, 10),
        deadline: payload.deadline,
        milestones,
        milestonePeriodCompletions: {},
        linkedHabitId: payload.linkedHabitId,
        linkedStateId: payload.linkedStateId,
        targetMetricValue: payload.targetMetricValue,
        targetDirection: payload.targetDirection ?? 'AT_LEAST',
        createdAt: new Date().toISOString(),
      },
      overallProgress:
        payload.computationType === 'MILESTONES' && milestones.length > 0
          ? Math.round((completedMilestones / milestones.length) * 1000) / 10
          : 0,
      currentMetricValue: payload.computationType === 'MILESTONES' ? completedMilestones : null,
      targetMetricValue:
        payload.computationType === 'MILESTONES'
          ? milestones.length
          : (payload.targetMetricValue ?? null),
      completedMilestones,
      totalMilestones: milestones.length,
      linkedEntityName: null,
      linkedEntityUnit: null,
    };
    this.goals = [...this.goals, item];
    return item;
  }

  async update(payload: GoalUpdateRequest): Promise<GoalWithProgress> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.goals) {
      return window.cadenzeApi.goals.update(payload);
    }
    const idx = this.goals.findIndex((item) => item.goal.id === payload.id);
    if (idx === -1) throw new Error(`GOAL_NOT_FOUND: ${payload.id}`);
    const current = this.goals[idx]!;
    const updated: GoalWithProgress = {
      ...current,
      goal: {
        ...current.goal,
        title: payload.title ?? current.goal.title,
        recurrence: payload.recurrence ?? current.goal.recurrence ?? 'NONE',
        startDate: payload.startDate ?? current.goal.startDate,
        deadline:
          payload.deadline === null
            ? undefined
            : (payload.deadline ?? current.goal.deadline),
      },
    };
    this.goals = this.goals.map((item) => (item.goal.id === updated.goal.id ? updated : item));
    return updated;
  }

  async transitionStatus(payload: GoalTransitionStatusRequest): Promise<GoalWithProgress> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.goals) {
      return window.cadenzeApi.goals.transitionStatus(payload);
    }
    const idx = this.goals.findIndex((item) => item.goal.id === payload.id);
    if (idx === -1) throw new Error(`GOAL_NOT_FOUND: ${payload.id}`);
    const current = this.goals[idx]!;
    const updated: GoalWithProgress = {
      ...current,
      goal: { ...current.goal, status: payload.nextStatus },
    };
    this.goals = this.goals.map((item) => (item.goal.id === updated.goal.id ? updated : item));
    return updated;
  }

  async toggleMilestone(payload: GoalToggleMilestoneRequest): Promise<GoalWithProgress> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.goals) {
      return window.cadenzeApi.goals.toggleMilestone(payload);
    }
    const idx = this.goals.findIndex((item) => item.goal.id === payload.goalId);
    if (idx === -1) throw new Error(`GOAL_NOT_FOUND: ${payload.goalId}`);
    const current = this.goals[idx]!;
    const milestones = current.goal.milestones.map((m) =>
      m.id === payload.milestoneId
        ? { ...m, completed: payload.completed !== undefined ? payload.completed : !m.completed }
        : m,
    );
    const completedMilestones = milestones.filter((m) => m.completed).length;
    const totalMilestones = milestones.length;
    const updated: GoalWithProgress = {
      ...current,
      goal: { ...current.goal, milestones },
      completedMilestones,
      totalMilestones,
      currentMetricValue: completedMilestones,
      targetMetricValue: totalMilestones,
      overallProgress:
        totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 1000) / 10 : 0,
    };
    this.goals = this.goals.map((item) => (item.goal.id === updated.goal.id ? updated : item));
    return updated;
  }

  async delete(payload: GoalIdRequest): Promise<void> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.goals) {
      return window.cadenzeApi.goals.delete(payload);
    }
    this.goals = this.goals.filter((item) => item.goal.id !== payload.id);
  }
}
