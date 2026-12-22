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
import type { StateGateway } from './state.gateway';

@Injectable()
export class DesktopIpcStateGateway implements StateGateway {
  private states: StateDefinition[] = [];
  private logs = new Map<string, number | null>();

  private ensureIpcReady(): void {
    if (window.cadenzeApi && !window.cadenzeApi.states) {
      throw new Error(
        'ELECTRON_RESTART_REQUIRED: Reinicia npm run dev para cargar los canales IPC de Estados.',
      );
    }
  }

  async list(payload?: StateListRequest): Promise<StateDefinition[]> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.states) {
      return window.cadenzeApi.states.list(payload);
    }
    return payload?.includeArchived
      ? [...this.states]
      : this.states.filter((state) => !state.archived);
  }

  async create(payload: StateCreateRequest): Promise<StateDefinition> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.states) {
      return window.cadenzeApi.states.create(payload);
    }
    const created: StateDefinition = {
      id: crypto.randomUUID(),
      name: payload.name,
      minScale: payload.minScale,
      maxScale: payload.maxScale,
      decimalPlaces: payload.decimalPlaces ?? 0,
      unit: payload.unit,
      chartRange: 'MONTH',
      archived: false,
      createdAt: new Date().toISOString(),
    };
    this.states = [...this.states, created];
    return created;
  }

  async update(payload: StateUpdateRequest): Promise<StateDefinition> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.states) {
      return window.cadenzeApi.states.update(payload);
    }
    const idx = this.states.findIndex((s) => s.id === payload.id);
    if (idx === -1) throw new Error(`STATE_NOT_FOUND: ${payload.id}`);
    const current = this.states[idx]!;
    const updated: StateDefinition = {
      ...current,
      name: payload.name ?? current.name,
      minScale: payload.minScale ?? current.minScale,
      maxScale: payload.maxScale ?? current.maxScale,
      decimalPlaces: payload.decimalPlaces ?? current.decimalPlaces,
      unit: payload.unit === null ? undefined : (payload.unit ?? current.unit),
      chartRange: payload.chartRange ?? current.chartRange,
      archived: payload.archived ?? current.archived,
    };
    this.states = this.states.map((s) => (s.id === updated.id ? updated : s));
    return updated;
  }

  async archive(payload: StateIdRequest): Promise<StateDefinition> {
    if (window.cadenzeApi?.states) {
      return window.cadenzeApi.states.archive(payload);
    }
    return this.update({ id: payload.id, archived: true });
  }

  async delete(payload: StateIdRequest): Promise<void> {
    if (window.cadenzeApi?.states) {
      return window.cadenzeApi.states.delete(payload);
    }
    this.states = this.states.filter((s) => s.id !== payload.id);
  }

  async logDay(payload: StateLogDayRequest): Promise<StateDayLogsResult> {
    if (window.cadenzeApi?.states) {
      return window.cadenzeApi.states.logDay(payload);
    }
    this.logs.set(`${payload.stateId}:${payload.date}`, payload.value);
    return this.getDayLogs({ date: payload.date });
  }

  async getDayLogs(payload: StateDayLogsRequest): Promise<StateDayLogsResult> {
    if (window.cadenzeApi?.states) {
      return window.cadenzeApi.states.getDayLogs(payload);
    }
    const day = Number(payload.date.slice(8, 10));
    const items = this.states
      .filter((s) => !s.archived)
      .map((state) => {
        const key = `${state.id}:${payload.date}`;
        const hasEntry = this.logs.has(key);
        const val = this.logs.get(key) ?? null;
        return {
          state,
          entry: hasEntry ? { day, value: val } : null,
          monthlyStats: {
            recordedDays: val !== null ? 1 : 0,
            average: val,
            min: val,
            max: val,
          },
        };
      });
    return { date: payload.date, month: payload.date.slice(0, 7), items };
  }

  async getHistory(payload: StateHistoryRequest): Promise<StateHistoryResult> {
    if (window.cadenzeApi?.states) {
      return window.cadenzeApi.states.getHistory(payload);
    }
    const state = this.states.find((s) => s.id === payload.stateId);
    if (!state) throw new Error(`STATE_NOT_FOUND: ${payload.stateId}`);
    return {
      state,
      points: [],
      summary: { recordedDays: 0, average: null, min: null, max: null },
    };
  }
}
