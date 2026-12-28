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
import { requireIpcNamespace } from './ipc-bridge.helper';

@Injectable()
export class DesktopIpcHabitGateway implements HabitGateway {
  private get habits() {
    return requireIpcNamespace('habits', 'Hábitos');
  }

  list(payload?: HabitListRequest): Promise<HabitDefinition[]> {
    return this.habits.list(payload);
  }

  create(payload: HabitCreateRequest): Promise<HabitDefinition> {
    return this.habits.create(payload);
  }

  update(payload: HabitUpdateRequest): Promise<HabitDefinition> {
    return this.habits.update(payload);
  }

  archive(payload: HabitIdRequest): Promise<HabitDefinition> {
    return this.habits.archive(payload);
  }

  delete(payload: HabitIdRequest): Promise<void> {
    return this.habits.delete(payload);
  }

  logDay(payload: HabitLogDayRequest): Promise<HabitDayLogsResult> {
    return this.habits.logDay(payload);
  }

  getDayLogs(payload: HabitDayLogsRequest): Promise<HabitDayLogsResult> {
    return this.habits.getDayLogs(payload);
  }

  getMonthlyStats(payload: HabitMonthlyStatsRequest): Promise<HabitMonthlyStats> {
    return this.habits.getMonthlyStats(payload);
  }
}
