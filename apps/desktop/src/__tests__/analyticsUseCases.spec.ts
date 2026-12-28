import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AppState } from '@cadenze/shared';
import type { AppStatePort } from '../application/ports';
import { getAnalyticsOverview } from '../application/use-cases/analytics/getAnalyticsOverview';
import { getRelationshipGraph } from '../application/use-cases/analytics/getRelationshipGraph';
import { createGoal } from '../application/use-cases/goal/createGoal';
import { createHabit } from '../application/use-cases/habit/createHabit';
import { logHabitDay } from '../application/use-cases/habit/logHabitDay';
import { saveJournalDay } from '../application/use-cases/journal/saveJournalDay';
import { createState } from '../application/use-cases/state/createState';
import { logStateDay } from '../application/use-cases/state/logStateDay';
import { GoalFsAdapter } from '../infrastructure/fs-adapters/goalFsAdapter';
import { HabitFsAdapter } from '../infrastructure/fs-adapters/habitFsAdapter';
import { JournalFsAdapter } from '../infrastructure/fs-adapters/journalFsAdapter';
import { StateFsAdapter } from '../infrastructure/fs-adapters/stateFsAdapter';

describe('analyticsUseCases (TF-I5-03 & TF-I5-04)', () => {
  let vaultDir: string;
  let appStatePort: AppStatePort;
  const goalRepo = new GoalFsAdapter();
  const habitRepo = new HabitFsAdapter();
  const stateRepo = new StateFsAdapter();
  const journalStorage = new JournalFsAdapter();

  beforeEach(async () => {
    vaultDir = await mkdtemp(join(tmpdir(), 'cadenze-analytics-'));
    const state: AppState = { activeVaultPath: vaultDir };
    appStatePort = {
      readState: async () => state,
      writeState: async () => undefined,
    };
  });

  afterEach(async () => {
    await rm(vaultDir, { recursive: true, force: true });
  });

  it('calcula rachas multi-mes y matrices de calor mensual/anual (TF-I5-03)', async () => {
    const habit = await createHabit(
      {
        name: 'Lectura',
        modality: 'BOOLEAN',
        recurrence: 'DAILY',
        targetThreshold: 1,
      },
      appStatePort,
      habitRepo,
    );

    const now = new Date('2026-12-03T12:00:00.000Z');
    // Racha cruzando mes: 29 nov, 30 nov, 01 dic, 02 dic (salto en 03 dic -> racha actual sigue en 4)
    await logHabitDay({ habitId: habit.id, date: '2026-11-29', completed: true }, appStatePort, habitRepo, now);
    await logHabitDay({ habitId: habit.id, date: '2026-11-30', completed: true }, appStatePort, habitRepo, now);
    await logHabitDay({ habitId: habit.id, date: '2026-12-01', completed: true }, appStatePort, habitRepo, now);
    await logHabitDay({ habitId: habit.id, date: '2026-12-02', completed: true }, appStatePort, habitRepo, now);

    // Racha previa mas corta con salto: 20 nov, 21 nov
    await logHabitDay({ habitId: habit.id, date: '2026-11-20', completed: true }, appStatePort, habitRepo, now);
    await logHabitDay({ habitId: habit.id, date: '2026-11-21', completed: true }, appStatePort, habitRepo, now);

    const state = await createState(
      { name: 'Ánimo', minScale: 0, maxScale: 10, decimalPlaces: 1, unit: 'pts' },
      appStatePort,
      stateRepo,
    );
    await logStateDay({ stateId: state.id, date: '2026-12-01', value: 6 }, appStatePort, stateRepo, now);
    await logStateDay({ stateId: state.id, date: '2026-12-02', value: null }, appStatePort, stateRepo, now);
    await logStateDay({ stateId: state.id, date: '2026-12-03', value: 0 }, appStatePort, stateRepo, now);

    const overview = await getAnalyticsOverview(
      { year: 2026, month: '2026-12' },
      appStatePort,
      habitRepo,
      stateRepo,
      goalRepo,
      now,
    );

    const habitSummary = overview.habits[0]!;
    expect(habitSummary.currentStreak).toBe(4);
    expect(habitSummary.maxStreak).toBe(4);
    expect(habitSummary.totalCompletedDays).toBe(6);
    expect(habitSummary.monthlyHeatmap).toHaveLength(31);
    expect(habitSummary.annualHeatmap).toHaveLength(365);

    const stateSeries = overview.states[0]!;
    expect(stateSeries.overallStats.recordedDays).toBe(2);
    expect(stateSeries.overallStats.average).toBe(3);
    expect(stateSeries.points.map((p) => p.value)).toEqual([6, null, 0]);
  });

  it('construye nodos y aristas del grafo desde #tags, wikilinks y metas (TF-I5-04)', async () => {
    const habit = await createHabit(
      { name: 'Gym', modality: 'BOOLEAN', recurrence: 'DAILY', targetThreshold: 1 },
      appStatePort,
      habitRepo,
    );
    const state = await createState(
      { name: 'Energía', minScale: 0, maxScale: 10, decimalPlaces: 0 },
      appStatePort,
      stateRepo,
    );
    const goalResult = await createGoal(
      {
        title: 'Constancia Gym',
        status: 'ACTIVE',
        computationType: 'HABIT_ACCUMULATION',
        startDate: '2026-12-01',
        deadline: '2026-12-31',
        milestones: [],
        linkedHabitId: habit.id,
        targetMetricValue: 10,
        targetDirection: 'AT_LEAST',
      },
      appStatePort,
      goalRepo,
      habitRepo,
      stateRepo,
    );

    await saveJournalDay(
      {
        date: '2026-12-21',
        rawMarkdown: [
          '09:00 ____',
          '## Mañana productiva',
          `Entrené hoy #enfoque [[habit:${habit.id}|Gym]] [[state:${state.id}|Energía]] [[goal:${goalResult.goal.id}|Constancia Gym]]`,
        ].join('\n'),
        allowPastEdit: true,
      },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00.000Z'),
    );

    const graph = await getRelationshipGraph(
      appStatePort,
      habitRepo,
      stateRepo,
      goalRepo,
      journalStorage,
    );

    expect(graph.nodes.some((n) => n.id === `habit:${habit.id}`)).toBe(true);
    expect(graph.nodes.some((n) => n.id === `state:${state.id}`)).toBe(true);
    expect(graph.nodes.some((n) => n.id === `goal:${goalResult.goal.id}`)).toBe(true);
    expect(graph.nodes.some((n) => n.id === 'journal:2026-12-21')).toBe(true);
    expect(graph.nodes.some((n) => n.id === 'tag:enfoque')).toBe(true);

    expect(graph.edges.some((e) => e.kind === 'goal_link' && e.target === `habit:${habit.id}`)).toBe(
      true,
    );
    expect(
      graph.edges.some(
        (e) => e.kind === 'tag' && e.source === 'journal:2026-12-21' && e.target === 'tag:enfoque',
      ),
    ).toBe(true);
    expect(
      graph.edges.some(
        (e) =>
          e.kind === 'reference' &&
          e.source === 'journal:2026-12-21' &&
          e.target === `state:${state.id}`,
      ),
    ).toBe(true);
  });
});
