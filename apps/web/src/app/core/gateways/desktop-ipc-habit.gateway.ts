import { Injectable } from '@angular/core';
import type {
  HabitCreateRequest,
  HabitDayLogsRequest,
  HabitDayLogsResult,
  HabitDefinition,
  HabitIdRequest,
  HabitListRequest,
  HabitLogDayRequest,
  HabitMonthlyStats,
  HabitMonthlyStatsRequest,
  HabitUpdateRequest,
} from '@cadenze/shared';
import type { HabitGateway } from './habit.gateway';

@Injectable()
export class DesktopIpcHabitGateway implements HabitGateway {
  private habits: HabitDefinition[] = [];
  private logs = new Map<string, { completed: boolean; value: number }>();

  private ensureIpcReady(): void {
    if (window.cadenzeApi && !window.cadenzeApi.habits) {
      throw new Error(
        'ELECTRON_RESTART_REQUIRED: Reinicia npm run dev para cargar los canales IPC de Hábitos.',
      );
    }
  }

  async list(payload?: HabitListRequest): Promise<HabitDefinition[]> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.habits) {
      return window.cadenzeApi.habits.list(payload);
    }
    return payload?.includeArchived
      ? [...this.habits]
      : this.habits.filter((habit) => !habit.archived);
  }

  async create(payload: HabitCreateRequest): Promise<HabitDefinition> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.habits) {
      return window.cadenzeApi.habits.create(payload);
    }
    const created: HabitDefinition = {
      id: crypto.randomUUID(),
      name: payload.name,
      modality: payload.modality,
      recurrence: payload.recurrence,
      targetThreshold: payload.modality === 'BOOLEAN' ? 1 : payload.targetThreshold,
      unit: payload.unit,
      heatmapRange: 'WEEK',
      archived: false,
      createdAt: new Date().toISOString(),
    };
    this.habits = [...this.habits, created];
    return created;
  }

  async update(payload: HabitUpdateRequest): Promise<HabitDefinition> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.habits) {
      return window.cadenzeApi.habits.update(payload);
    }
    const idx = this.habits.findIndex((h) => h.id === payload.id);
    if (idx === -1) throw new Error(`HABIT_NOT_FOUND: ${payload.id}`);
    const current = this.habits[idx]!;
    const updated: HabitDefinition = {
      ...current,
      name: payload.name ?? current.name,
      modality: payload.modality ?? current.modality,
      recurrence: payload.recurrence ?? current.recurrence,
      targetThreshold: payload.targetThreshold ?? current.targetThreshold,
      unit: payload.unit === null ? undefined : (payload.unit ?? current.unit),
      heatmapRange: payload.heatmapRange ?? current.heatmapRange,
      archived: payload.archived ?? current.archived,
    };
    this.habits = this.habits.map((h) => (h.id === updated.id ? updated : h));
    return updated;
  }

  async archive(payload: HabitIdRequest): Promise<HabitDefinition> {
    if (window.cadenzeApi?.habits) {
      return window.cadenzeApi.habits.archive(payload);
    }
    return this.update({ id: payload.id, archived: true });
  }

  async delete(payload: HabitIdRequest): Promise<void> {
    if (window.cadenzeApi?.habits) {
      return window.cadenzeApi.habits.delete(payload);
    }
    this.habits = this.habits.filter((h) => h.id !== payload.id);
  }

  async logDay(payload: HabitLogDayRequest): Promise<HabitDayLogsResult> {
    if (window.cadenzeApi?.habits) {
      return window.cadenzeApi.habits.logDay(payload);
    }
    this.logs.set(`${payload.habitId}:${payload.date}`, {
      completed: payload.completed ?? (payload.value ?? 0) > 0,
      value: payload.value ?? (payload.completed ? 1 : 0),
    });
    return this.getDayLogs({ date: payload.date });
  }

  async getDayLogs(payload: HabitDayLogsRequest): Promise<HabitDayLogsResult> {
    if (window.cadenzeApi?.habits) {
      return window.cadenzeApi.habits.getDayLogs(payload);
    }
    const day = Number(payload.date.slice(8, 10));
    const items = this.habits
      .filter((h) => !h.archived)
      .map((habit) => {
        const stored = this.logs.get(`${habit.id}:${payload.date}`);
        return {
          habit,
          entry: stored ? { day, completed: stored.completed, value: stored.value } : null,
          monthlyStats: {
            completedDays: stored?.completed ? 1 : 0,
            totalVolume: stored?.value ?? 0,
            adherenceRate: stored?.completed ? 100 : 0,
            currentStreak: stored?.completed ? 1 : 0,
            maxStreak: stored?.completed ? 1 : 0,
          },
        };
      });
    return { date: payload.date, month: payload.date.slice(0, 7), items };
  }

  async getMonthlyStats(payload: HabitMonthlyStatsRequest): Promise<HabitMonthlyStats> {
    if (window.cadenzeApi?.habits) {
      return window.cadenzeApi.habits.getMonthlyStats(payload);
    }
    return {
      completedDays: 0,
      totalVolume: 0,
      adherenceRate: 0,
      currentStreak: 0,
      maxStreak: 0,
    };
  }
}
