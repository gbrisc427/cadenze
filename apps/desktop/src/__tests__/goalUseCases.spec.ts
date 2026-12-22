import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GoalCreateRequestSchema, type AppState } from '@cadenze/shared';
import type { AppStatePort } from '../application/ports';
import { createGoal } from '../application/use-cases/goal/createGoal';
import { deleteGoal } from '../application/use-cases/goal/deleteGoal';
import { listGoals } from '../application/use-cases/goal/listGoals';
import { toggleGoalMilestone } from '../application/use-cases/goal/toggleGoalMilestone';
import { transitionGoalStatus } from '../application/use-cases/goal/transitionGoalStatus';
import { updateGoal } from '../application/use-cases/goal/updateGoal';
import { createHabit } from '../application/use-cases/habit/createHabit';
import { logHabitDay } from '../application/use-cases/habit/logHabitDay';
import { createState } from '../application/use-cases/state/createState';
import { logStateDay } from '../application/use-cases/state/logStateDay';
import { GoalFsAdapter } from '../infrastructure/fs-adapters/goalFsAdapter';
import { HabitFsAdapter } from '../infrastructure/fs-adapters/habitFsAdapter';
import { StateFsAdapter } from '../infrastructure/fs-adapters/stateFsAdapter';

describe('goalUseCases (TF-I5-01 & TF-I5-02)', () => {
  let vaultDir: string;
  let appStatePort: AppStatePort;
  const goalRepo = new GoalFsAdapter();
  const habitRepo = new HabitFsAdapter();
  const stateRepo = new StateFsAdapter();

  beforeEach(async () => {
    vaultDir = await mkdtemp(join(tmpdir(), 'cadenze-goals-'));
    const state: AppState = { activeVaultPath: vaultDir };
    appStatePort = {
      readState: async () => state,
      writeState: async () => undefined,
    };
  });

  afterEach(async () => {
    await rm(vaultDir, { recursive: true, force: true });
  });

  it('rechaza creacion sin deadline mediante validacion Zod', () => {
    const parsed = GoalCreateRequestSchema.safeParse({
      title: 'Sin fecha limite',
      computationType: 'MILESTONES',
      milestones: [],
    });
    expect(parsed.success).toBe(false);
  });

  it('gestiona hitos, transiciones de estado, actualizacion y borrado en disco', async () => {
    const created = await createGoal(
      {
        title: 'Lanzar beta',
        status: 'DRAFT',
        computationType: 'MILESTONES',
        startDate: '2026-12-01',
        deadline: '2026-12-31',
        milestones: [
          { title: 'Diseñar', completed: false },
          { title: 'Probar', completed: false },
        ],
        targetDirection: 'AT_LEAST',
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );

    expect(created.overallProgress).toBe(0);
    expect(created.totalMilestones).toBe(2);

    const toggled = await toggleGoalMilestone(
      {
        goalId: created.goal.id,
        milestoneId: created.goal.milestones[0]!.id,
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(toggled.overallProgress).toBe(50);

    await expect(
      transitionGoalStatus(
        { id: created.goal.id, nextStatus: 'COMPLETED' },
        appStatePort,
        goalRepo,
        habitRepo,
        stateRepo,
      ),
    ).rejects.toThrow('INVALID_GOAL_TRANSITION');

    const activated = await transitionGoalStatus(
      { id: created.goal.id, nextStatus: 'ACTIVE' },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(activated.goal.status).toBe('ACTIVE');

    const renamed = await updateGoal(
      { id: created.goal.id, title: 'Lanzar beta v0.1' },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(renamed.goal.title).toBe('Lanzar beta v0.1');

    await deleteGoal({ id: created.goal.id }, appStatePort, goalRepo);
    const remaining = await listGoals({}, appStatePort, goalRepo, habitRepo, stateRepo);
    expect(remaining).toHaveLength(0);
  });

  it('hidrata progreso automaticamente desde buckets reales de habitos y estados', async () => {
    const habit = await createHabit(
      {
        name: 'Correr',
        modality: 'DISCRETE',
        recurrence: 'DAILY',
        targetThreshold: 5,
        unit: 'km',
      },
      appStatePort,
      habitRepo,
    );
    const state = await createState(
      {
        name: 'Foco',
        minScale: 0,
        maxScale: 10,
        decimalPlaces: 1,
        unit: 'pts',
      },
      appStatePort,
      stateRepo,
    );

    const now = new Date('2026-12-20T12:00:00.000Z');
    await logHabitDay({ habitId: habit.id, date: '2026-12-10', value: 10 }, appStatePort, habitRepo, now);
    await logHabitDay({ habitId: habit.id, date: '2026-12-11', value: 15 }, appStatePort, habitRepo, now);

    await logStateDay({ stateId: state.id, date: '2026-12-10', value: 8 }, appStatePort, stateRepo, now);
    await logStateDay({ stateId: state.id, date: '2026-12-11', value: 0 }, appStatePort, stateRepo, now);
    await logStateDay({ stateId: state.id, date: '2026-12-12', value: null }, appStatePort, stateRepo, now);

    await createGoal(
      {
        title: 'Acumular 50 km',
        status: 'ACTIVE',
        computationType: 'HABIT_ACCUMULATION',
        startDate: '2026-12-01',
        deadline: '2026-12-31',
        milestones: [],
        linkedHabitId: habit.id,
        targetMetricValue: 50,
        targetDirection: 'AT_LEAST',
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
      now,
    );

    await createGoal(
      {
        title: 'Foco >= 8',
        status: 'ACTIVE',
        computationType: 'STATE_TRACKING',
        startDate: '2026-12-01',
        deadline: '2026-12-31',
        milestones: [],
        linkedStateId: state.id,
        targetMetricValue: 8,
        targetDirection: 'AT_LEAST',
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
      now,
    );

    const listed = await listGoals({}, appStatePort, goalRepo, habitRepo, stateRepo);
    const habitGoal = listed.find((g) => g.goal.computationType === 'HABIT_ACCUMULATION');
    const stateGoal = listed.find((g) => g.goal.computationType === 'STATE_TRACKING');

    expect(habitGoal?.currentMetricValue).toBe(25);
    expect(habitGoal?.overallProgress).toBe(50);
    expect(stateGoal?.currentMetricValue).toBe(4);
    expect(stateGoal?.overallProgress).toBe(50);
  });
});
