import { describe, expect, it } from 'vitest';
import type { GoalWithProgress } from '@cadenze/shared';
import { sortGoalItems } from './goals-sort.helper';

function makeGoal(id: string, title: string, progress: number, deadline: string): GoalWithProgress {
  return {
    goal: {
      id,
      title,
      status: 'ACTIVE',
      computationType: 'MILESTONES',
      startDate: '2026-12-01',
      deadline,
      milestones: [],
      targetDirection: 'AT_LEAST',
      createdAt: '2026-12-01T00:00:00.000Z',
    },
    overallProgress: progress,
    currentMetricValue: null,
    targetMetricValue: null,
    completedMilestones: 0,
    totalMilestones: 0,
    linkedEntityName: null,
    linkedEntityUnit: null,
  };
}

describe('goals-sort.helper', () => {
  it('sorts goals by PROGRESS_DESC, PROGRESS_ASC, DEADLINE_ASC, and CUSTOM order', () => {
    const items = [
      makeGoal('a', 'Alpha', 40, '2026-12-30'),
      makeGoal('b', 'Beta', 90, '2027-01-10'),
      makeGoal('c', 'Gamma', 15, '2026-12-25'),
    ];

    expect(sortGoalItems(items, 'PROGRESS_DESC', []).map((g) => g.goal.id)).toEqual(['b', 'a', 'c']);
    expect(sortGoalItems(items, 'PROGRESS_ASC', []).map((g) => g.goal.id)).toEqual(['c', 'a', 'b']);
    expect(sortGoalItems(items, 'DEADLINE_ASC', []).map((g) => g.goal.id)).toEqual(['c', 'a', 'b']);
    // Goal 'b' missing from customOrder -> appended at the end
    expect(sortGoalItems(items, 'CUSTOM', ['c', 'a']).map((g) => g.goal.id)).toEqual(['c', 'a', 'b']);
  });
});
