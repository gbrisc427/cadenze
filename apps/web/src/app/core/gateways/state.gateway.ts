import { InjectionToken } from '@angular/core';
import type {
  StateCreateRequest,
  StateDayLogsRequest,
  StateDayLogsResult,
  StateDefinition,
  StateHistoryRequest,
  StateHistoryResult,
  StateIdRequest,
  StateListRequest,
  StateLogDayRequest,
  StateUpdateRequest,
} from '@cadenze/shared';

export interface StateGateway {
  list(payload?: StateListRequest): Promise<StateDefinition[]>;
  create(payload: StateCreateRequest): Promise<StateDefinition>;
  update(payload: StateUpdateRequest): Promise<StateDefinition>;
  archive(payload: StateIdRequest): Promise<StateDefinition>;
  delete(payload: StateIdRequest): Promise<void>;
  logDay(payload: StateLogDayRequest): Promise<StateDayLogsResult>;
  getDayLogs(payload: StateDayLogsRequest): Promise<StateDayLogsResult>;
  getHistory(payload: StateHistoryRequest): Promise<StateHistoryResult>;
}

export const STATE_GATEWAY = new InjectionToken<StateGateway>('STATE_GATEWAY');
