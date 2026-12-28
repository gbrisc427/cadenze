import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HabitDefinition } from '@cadenze/shared';
import { HABIT_GATEWAY, type HabitGateway } from '../../core/gateways/habit.gateway';
import { HabitPanelComponent } from './habit-panel.component';

describe('HabitPanelComponent (Nivel 3)', () => {
  let habits: HabitDefinition[];
  let logDaySpy: ReturnType<typeof vi.fn>;
  let archiveSpy: ReturnType<typeof vi.fn>;
  let deleteSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    habits = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Reflexión',
        modality: 'BOOLEAN',
        recurrence: 'DAILY',
        targetThreshold: 1,
        heatmapRange: 'WEEK',
        archived: false,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Leer',
        modality: 'DISCRETE',
        recurrence: 'DAILY',
        targetThreshold: 20,
        unit: 'pág',
        heatmapRange: 'WEEK',
        archived: false,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ];

    logDaySpy = vi.fn(async (payload: { habitId: string; date: string; completed?: boolean; value?: number }) => ({
      date: payload.date,
      month: payload.date.slice(0, 7),
      items: habits
        .filter((h) => !h.archived)
        .map((habit) => ({
          habit,
          entry:
            habit.id === payload.habitId
              ? {
                  day: Number(payload.date.slice(8, 10)),
                  completed: payload.completed ?? (payload.value ?? 0) >= habit.targetThreshold,
                  value: payload.value ?? (payload.completed ? 1 : 0),
                }
              : null,
          monthlyStats: {
            completedDays: 1,
            totalVolume: payload.value ?? 1,
            adherenceRate: 100,
            currentStreak: 1,
            maxStreak: 1,
          },
        })),
    }));

    archiveSpy = vi.fn(async ({ id }: { id: string }) => {
      habits = habits.map((h) => (h.id === id ? { ...h, archived: true } : h));
      return habits.find((h) => h.id === id)!;
    });

    deleteSpy = vi.fn(async ({ id }: { id: string }) => {
      habits = habits.filter((h) => h.id !== id);
    });

    const gatewayStub: HabitGateway = {
      list: async (req) =>
        req?.includeArchived ? [...habits] : habits.filter((h) => !h.archived),
      create: async (req) => {
        const created: HabitDefinition = {
          id: '33333333-3333-4333-8333-333333333333',
          ...req,
          heatmapRange: 'WEEK',
          archived: false,
          createdAt: '2026-12-21T10:00:00.000Z',
        };
        habits = [...habits, created];
        return created;
      },
      update: async (req) => habits.find((h) => h.id === req.id)!,
      archive: archiveSpy as HabitGateway['archive'],
      delete: deleteSpy as HabitGateway['delete'],
      logDay: logDaySpy as HabitGateway['logDay'],
      getDayLogs: async ({ date }) => ({
        date,
        month: date.slice(0, 7),
        items: habits
          .filter((h) => !h.archived)
          .map((habit) => ({
            habit,
            entry: null,
            monthlyStats: {
              completedDays: 0,
              totalVolume: 0,
              adherenceRate: 0,
              currentStreak: 0,
              maxStreak: 0,
            },
          })),
      }),
      getMonthlyStats: async () => ({
        completedDays: 0,
        totalVolume: 0,
        adherenceRate: 0,
        currentStreak: 0,
        maxStreak: 0,
      }),
    };

    await TestBed.configureTestingModule({
      imports: [HabitPanelComponent],
      providers: [{ provide: HABIT_GATEWAY, useValue: gatewayStub }],
    }).compileComponents();
  });

  it('logs boolean and discrete habits and blocks future dates', async () => {
    const fixture = TestBed.createComponent(HabitPanelComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-21');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    await component.ngOnInit();

    await component.onLogBoolean(habits[0]!.id, true);
    expect(logDaySpy).toHaveBeenCalledWith({
      habitId: habits[0]!.id,
      date: '2026-12-21',
      completed: true,
    });

    await component.onLogDiscrete(habits[1]!.id, 5);
    expect(logDaySpy).toHaveBeenCalledWith({
      habitId: habits[1]!.id,
      date: '2026-12-21',
      value: 5,
    });

    await component.onDateChange('2026-12-25');
    expect(component.selectedDate()).toBe('2026-12-21');
    expect(component.errorMessage()).not.toBeNull();
  });

  it('supports both archiving and permanent deletion from modal actions', async () => {
    const fixture = TestBed.createComponent(HabitPanelComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-21');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    await component.ngOnInit();

    await component.onArchiveHabit(habits[0]!.id);
    expect(archiveSpy).toHaveBeenCalledTimes(1);

    await component.onDeleteHabitForever(habits[1]!.id);
    expect(deleteSpy).toHaveBeenCalledTimes(1);
  });
});
