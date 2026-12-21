import { InjectionToken } from '@angular/core';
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

export interface HabitGateway {
  list(payload?: HabitListRequest): Promise<HabitDefinition[]>;
  create(payload: HabitCreateRequest): Promise<HabitDefinition>;
  update(payload: HabitUpdateRequest): Promise<HabitDefinition>;
  archive(payload: HabitIdRequest): Promise<HabitDefinition>;
  delete(payload: HabitIdRequest): Promise<void>;
  logDay(payload: HabitLogDayRequest): Promise<HabitDayLogsResult>;
  getDayLogs(payload: HabitDayLogsRequest): Promise<HabitDayLogsResult>;
  getMonthlyStats(payload: HabitMonthlyStatsRequest): Promise<HabitMonthlyStats>;
}

export const HABIT_GATEWAY = new InjectionToken<HabitGateway>('HABIT_GATEWAY');
