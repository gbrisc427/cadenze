import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GoalWithProgress } from '@cadenze/shared';
import { GOAL_GATEWAY, type GoalGateway } from '../../core/gateways/goal.gateway';
import { HABIT_GATEWAY, type HabitGateway } from '../../core/gateways/habit.gateway';
import { STATE_GATEWAY, type StateGateway } from '../../core/gateways/state.gateway';
import { GoalPanelComponent } from './goal-panel.component';

describe('GoalPanelComponent', () => {
  let goals: GoalWithProgress[];
  let toggleSpy: ReturnType<typeof vi.fn>;
  let transitionSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    goals = [
      {
        goal: {
          id: '11111111-1111-4111-8111-111111111111',
          title: 'Lanzar CADENZE Beta',
          status: 'ACTIVE',
          recurrence: 'NONE',
          computationType: 'MILESTONES',
          startDate: '2026-12-01',
          deadline: '2026-12-31',
          milestones: [
            { id: '00000000-0000-4000-8000-000000000001', title: 'Hito 1', completed: false },
            { id: '00000000-0000-4000-8000-000000000002', title: 'Hito 2', completed: false },
          ],
          milestonePeriodCompletions: {},
          targetDirection: 'AT_LEAST',
          createdAt: '2026-12-01T10:00:00.000Z',
        },
        overallProgress: 0,
        currentMetricValue: 0,
        targetMetricValue: 2,
        completedMilestones: 0,
        totalMilestones: 2,
        linkedEntityName: null,
        linkedEntityUnit: null,
      },
    ];

    toggleSpy = vi.fn(
      async (req: { goalId: string; milestoneId: string; completed?: boolean }) => {
        const current = goals[0]!;
        const milestones = current.goal.milestones.map((m) =>
          m.id === req.milestoneId ? { ...m, completed: req.completed ?? !m.completed } : m,
        );
        const completed = milestones.filter((m) => m.completed).length;
        const updated: GoalWithProgress = {
          ...current,
          goal: { ...current.goal, milestones },
          completedMilestones: completed,
          totalMilestones: milestones.length,
          overallProgress: (completed / milestones.length) * 100,
        };
        goals = [updated];
        return updated;
      },
    );

    transitionSpy = vi.fn(async (req: { id: string; nextStatus: GoalWithProgress['goal']['status'] }) => {
      const updated: GoalWithProgress = {
        ...goals[0]!,
        goal: { ...goals[0]!.goal, status: req.nextStatus },
      };
      goals = [updated];
      return updated;
    });

    const goalGatewayStub: GoalGateway = {
      list: async () => [...goals],
      create: async () => goals[0]!,
      update: async () => goals[0]!,
      transitionStatus: transitionSpy as GoalGateway['transitionStatus'],
      toggleMilestone: toggleSpy as GoalGateway['toggleMilestone'],
      delete: async () => undefined,
    };

    const habitGatewayStub: HabitGateway = {
      list: async () => [],
      create: async () => {
        throw new Error('unused');
      },
      update: async () => {
        throw new Error('unused');
      },
      archive: async () => {
        throw new Error('unused');
      },
      delete: async () => undefined,
      logDay: async () => {
        throw new Error('unused');
      },
      getDayLogs: async () => {
        throw new Error('unused');
      },
      getMonthlyStats: async () => {
        throw new Error('unused');
      },
    };

    const stateGatewayStub: StateGateway = {
      list: async () => [],
      create: async () => {
        throw new Error('unused');
      },
      update: async () => {
        throw new Error('unused');
      },
      archive: async () => {
        throw new Error('unused');
      },
      delete: async () => undefined,
      logDay: async () => {
        throw new Error('unused');
      },
      getDayLogs: async () => {
        throw new Error('unused');
      },
      getHistory: async () => {
        throw new Error('unused');
      },
    };

    await TestBed.configureTestingModule({
      imports: [GoalPanelComponent],
      providers: [
        { provide: GOAL_GATEWAY, useValue: goalGatewayStub },
        { provide: HABIT_GATEWAY, useValue: habitGatewayStub },
        { provide: STATE_GATEWAY, useValue: stateGatewayStub },
      ],
    }).compileComponents();
  });

  it('loads active goals, toggles a milestone and transitions status via gateway', async () => {
    const fixture = TestBed.createComponent(GoalPanelComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(component.filteredGoals()).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Lanzar CADENZE Beta');

    const cardHost = fixture.nativeElement.querySelector('app-goal-card') as HTMLElement;
    const cardArticle = cardHost.querySelector('article') as HTMLElement;
    expect(cardHost.classList.contains('h-full')).toBe(false);
    expect(cardHost.classList.contains('shrink-0')).toBe(true);
    expect(cardArticle.classList.contains('h-full')).toBe(false);

    await component.onToggleMilestone({
      goalId: goals[0]!.goal.id,
      milestoneId: goals[0]!.goal.milestones[0]!.id,
      completed: true,
    });
    expect(toggleSpy).toHaveBeenCalledTimes(1);
    expect(component.goals()[0]?.overallProgress).toBe(50);

    await component.onTransitionStatus({
      id: goals[0]!.goal.id,
      nextStatus: 'COMPLETED',
    });
    expect(transitionSpy).toHaveBeenCalledWith({
      id: goals[0]!.goal.id,
      nextStatus: 'COMPLETED',
    });
    expect(component.goals()[0]?.goal.status).toBe('COMPLETED');
  });
});
