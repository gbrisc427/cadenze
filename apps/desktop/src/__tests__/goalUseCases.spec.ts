import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GoalCreateRequestSchema, type AppState } from '@cadenze/shared';
import type { AppStatePort } from '../application/ports';
import { createGoal } from '../application/use-cases/goal/createGoal';
import { deleteGoal } from '../application/use-cases/goal/deleteGoal';
import { listGoals } from '../application/use-cases/goal/listGoals';
import { createGoalStatusSyncer } from '../application/use-cases/goal/syncGoalStatuses';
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

  it('autocompleta metas ACTIVE al alcanzar 100% por hitos o por habitos', async () => {
    const milestoneGoal = await createGoal(
      {
        title: 'Completar hitos',
        status: 'ACTIVE',
        computationType: 'MILESTONES',
        startDate: '2026-12-01',
        deadline: '2026-12-31',
        milestones: [
          { title: 'Hito 1', completed: false },
          { title: 'Hito 2', completed: false },
        ],
        targetDirection: 'AT_LEAST',
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );

    const afterFirst = await toggleGoalMilestone(
      {
        goalId: milestoneGoal.goal.id,
        milestoneId: milestoneGoal.goal.milestones[0]!.id,
        completed: true,
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(afterFirst.goal.status).toBe('ACTIVE');
    expect(afterFirst.overallProgress).toBe(50);

    const afterSecond = await toggleGoalMilestone(
      {
        goalId: milestoneGoal.goal.id,
        milestoneId: milestoneGoal.goal.milestones[1]!.id,
        completed: true,
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(afterSecond.goal.status).toBe('COMPLETED');
    expect(afterSecond.overallProgress).toBe(100);

    const habit = await createHabit(
      {
        name: 'Leer',
        modality: 'DISCRETE',
        recurrence: 'DAILY',
        targetThreshold: 10,
        unit: 'pag',
      },
      appStatePort,
      habitRepo,
    );
    const now = new Date('2026-12-20T12:00:00.000Z');
    const habitGoal = await createGoal(
      {
        title: 'Leer 20 paginas',
        status: 'ACTIVE',
        computationType: 'HABIT_ACCUMULATION',
        startDate: '2026-12-01',
        deadline: '2026-12-31',
        milestones: [],
        linkedHabitId: habit.id,
        targetMetricValue: 20,
        targetDirection: 'AT_LEAST',
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
      now,
    );

    const goalStatusSync = createGoalStatusSyncer(goalRepo, habitRepo, stateRepo);
    await logHabitDay(
      { habitId: habit.id, date: '2026-12-10', value: 20 },
      appStatePort,
      habitRepo,
      now,
      goalStatusSync,
    );

    const writeGoalsSpy = vi.spyOn(goalRepo, 'writeGoals');
    const listedAfterHabit = await listGoals(
      { status: 'COMPLETED' },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(writeGoalsSpy).not.toHaveBeenCalled();
    writeGoalsSpy.mockRestore();
    expect(listedAfterHabit.map((g) => g.goal.id)).toContain(milestoneGoal.goal.id);
    expect(listedAfterHabit.map((g) => g.goal.id)).toContain(habitGoal.goal.id);

    const persistedGoals = await goalRepo.readGoals(vaultDir);
    expect(persistedGoals.find((g) => g.id === milestoneGoal.goal.id)?.status).toBe('COMPLETED');
    expect(persistedGoals.find((g) => g.id === habitGoal.goal.id)?.status).toBe('COMPLETED');

    // COMPLETED -> DRAFT permitido; en DRAFT al 100% solo puede volver a COMPLETED
    const toDraft = await transitionGoalStatus(
      { id: milestoneGoal.goal.id, nextStatus: 'DRAFT' },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(toDraft.goal.status).toBe('DRAFT');

    await expect(
      transitionGoalStatus(
        { id: milestoneGoal.goal.id, nextStatus: 'ACTIVE' },
        appStatePort,
        goalRepo,
        habitRepo,
        stateRepo,
      ),
    ).rejects.toThrow('INVALID_GOAL_TRANSITION');
    await expect(
      transitionGoalStatus(
        { id: milestoneGoal.goal.id, nextStatus: 'ABANDONED' },
        appStatePort,
        goalRepo,
        habitRepo,
        stateRepo,
      ),
    ).rejects.toThrow('INVALID_GOAL_TRANSITION');

    const backToCompleted = await transitionGoalStatus(
      { id: milestoneGoal.goal.id, nextStatus: 'COMPLETED' },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(backToCompleted.goal.status).toBe('COMPLETED');

    // ABANDONED -> ACTIVE y ABANDONED -> DRAFT permitidos
    const abandonedSource = await createGoal(
      {
        title: 'Meta pausada',
        status: 'ABANDONED',
        computationType: 'MILESTONES',
        startDate: '2026-12-01',
        deadline: '2026-12-31',
        milestones: [{ title: 'Hito unico', completed: false }],
        targetDirection: 'AT_LEAST',
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    const reactivated = await transitionGoalStatus(
      { id: abandonedSource.goal.id, nextStatus: 'ACTIVE' },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(reactivated.goal.status).toBe('ACTIVE');

    const reAbandoned = await transitionGoalStatus(
      { id: abandonedSource.goal.id, nextStatus: 'ABANDONED' },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(reAbandoned.goal.status).toBe('ABANDONED');

    const abandonedToDraft = await transitionGoalStatus(
      { id: abandonedSource.goal.id, nextStatus: 'DRAFT' },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(abandonedToDraft.goal.status).toBe('DRAFT');

    // Desmarcar un hito de una meta COMPLETED vuelve automaticamente a ACTIVE
    const unchecked = await toggleGoalMilestone(
      {
        goalId: milestoneGoal.goal.id,
        milestoneId: milestoneGoal.goal.milestones[0]!.id,
        completed: false,
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(unchecked.overallProgress).toBe(50);
    expect(unchecked.goal.status).toBe('ACTIVE');

    // Volver a marcarlo la autocompleta, y anadir un hito nuevo la devuelve a ACTIVE
    const recompleted = await toggleGoalMilestone(
      {
        goalId: milestoneGoal.goal.id,
        milestoneId: milestoneGoal.goal.milestones[0]!.id,
        completed: true,
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(recompleted.goal.status).toBe('COMPLETED');

    const withNewMilestone = await updateGoal(
      {
        id: milestoneGoal.goal.id,
        milestones: [
          ...recompleted.goal.milestones,
          { title: 'Hito 3', completed: false },
        ],
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(withNewMilestone.overallProgress).toBeLessThan(100);
    expect(withNewMilestone.goal.status).toBe('ACTIVE');

    // Reducir el progreso de un habito vinculado por debajo de 100% reabre la meta automaticamente al mutar
    await logHabitDay(
      { habitId: habit.id, date: '2026-12-10', value: 10 },
      appStatePort,
      habitRepo,
      now,
      goalStatusSync,
    );
    const listedAfterHabitDrop = await listGoals({}, appStatePort, goalRepo, habitRepo, stateRepo);
    const reopenedHabitGoal = listedAfterHabitDrop.find((g) => g.goal.id === habitGoal.goal.id);
    expect(reopenedHabitGoal?.overallProgress).toBe(50);
    expect(reopenedHabitGoal?.goal.status).toBe('ACTIVE');
  });

  it('crea metas recurrentes WEEKLY sin deadline, autocompleta hitos del ciclo y valida Zod', async () => {
    const validWeekly = GoalCreateRequestSchema.safeParse({
      title: 'Revision semanal',
      recurrence: 'WEEKLY',
      computationType: 'MILESTONES',
      milestones: [{ title: 'Planificar semana', completed: false }],
    });
    expect(validWeekly.success).toBe(true);

    const created = await createGoal(
      {
        title: 'Revision semanal',
        status: 'ACTIVE',
        recurrence: 'WEEKLY',
        computationType: 'MILESTONES',
        milestones: [
          { title: 'Planificar', completed: false },
          { title: 'Revisar', completed: false },
        ],
        targetDirection: 'AT_LEAST',
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );

    expect(created.goal.recurrence).toBe('WEEKLY');
    expect(created.goal.deadline).toBeUndefined();
    expect(created.periodProgress?.completed).toBe(false);

    const step1 = await toggleGoalMilestone(
      { goalId: created.goal.id, milestoneId: created.goal.milestones[0]!.id, completed: true },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(step1.overallProgress).toBe(50);
    expect(step1.goal.status).toBe('ACTIVE');

    const step2 = await toggleGoalMilestone(
      { goalId: created.goal.id, milestoneId: created.goal.milestones[1]!.id, completed: true },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );
    expect(step2.overallProgress).toBe(100);
    expect(step2.goal.status).toBe('COMPLETED');
    expect(step2.periodProgress?.completed).toBe(true);
    expect(step2.periodProgress?.currentStreak).toBe(1);
  });
});
