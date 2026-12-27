import { Injectable } from '@angular/core';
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
import { requireIpcNamespace } from './ipc-bridge.helper';
import type { StateGateway } from './state.gateway';

@Injectable()
export class DesktopIpcStateGateway implements StateGateway {
  private get states() {
    return requireIpcNamespace('states', 'Estados');
  }

  list(payload?: StateListRequest): Promise<StateDefinition[]> {
    return this.states.list(payload);
  }

  create(payload: StateCreateRequest): Promise<StateDefinition> {
    return this.states.create(payload);
  }

  update(payload: StateUpdateRequest): Promise<StateDefinition> {
    return this.states.update(payload);
  }

  archive(payload: StateIdRequest): Promise<StateDefinition> {
    return this.states.archive(payload);
  }

  delete(payload: StateIdRequest): Promise<void> {
    return this.states.delete(payload);
  }

  logDay(payload: StateLogDayRequest): Promise<StateDayLogsResult> {
    return this.states.logDay(payload);
  }

  getDayLogs(payload: StateDayLogsRequest): Promise<StateDayLogsResult> {
    return this.states.getDayLogs(payload);
  }

  getHistory(payload: StateHistoryRequest): Promise<StateHistoryResult> {
    return this.states.getHistory(payload);
  }
}
