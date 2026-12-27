import {
  IPC_CHANNELS,
  StateCreateRequestSchema,
  StateDayLogsRequestSchema,
  StateHistoryRequestSchema,
  StateIdRequestSchema,
  StateListRequestSchema,
  StateLogDayRequestSchema,
  StateUpdateRequestSchema,
} from '@cadenze/shared';
import { archiveState } from '../../application/use-cases/state/archiveState';
import { createState } from '../../application/use-cases/state/createState';
import { deleteState } from '../../application/use-cases/state/deleteState';
import { getStateDayLogs } from '../../application/use-cases/state/getStateDayLogs';
import { getStateHistory } from '../../application/use-cases/state/getStateHistory';
import { listStates } from '../../application/use-cases/state/listStates';
import { logStateDay } from '../../application/use-cases/state/logStateDay';
import { updateState } from '../../application/use-cases/state/updateState';
import type { DesktopPorts } from '../../compositionRoot';
import { registerValidatedIpcHandler } from './ipcHelper';

export function registerStateIpcHandlers(ports: DesktopPorts): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.STATE_LIST,
    StateListRequestSchema,
    (payload) => listStates(payload, ports.appStatePort, ports.stateRepo),
    { defaultPayload: {} },
  );

  registerValidatedIpcHandler(IPC_CHANNELS.STATE_CREATE, StateCreateRequestSchema, (payload) =>
    createState(payload, ports.appStatePort, ports.stateRepo, ports.clock.now(), ports.idGenerator),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.STATE_UPDATE, StateUpdateRequestSchema, (payload) =>
    updateState(payload, ports.appStatePort, ports.stateRepo),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.STATE_ARCHIVE, StateIdRequestSchema, (payload) =>
    archiveState(payload, ports.appStatePort, ports.stateRepo),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.STATE_DELETE, StateIdRequestSchema, (payload) =>
    deleteState(payload, ports.appStatePort, ports.stateRepo, ports.goalStatusSync),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.STATE_LOG_DAY, StateLogDayRequestSchema, (payload) =>
    logStateDay(
      payload,
      ports.appStatePort,
      ports.stateRepo,
      ports.clock.now(),
      ports.goalStatusSync,
    ),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.STATE_GET_DAY_LOGS,
    StateDayLogsRequestSchema,
    (payload) => getStateDayLogs(payload, ports.appStatePort, ports.stateRepo),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.STATE_GET_HISTORY,
    StateHistoryRequestSchema,
    (payload) => getStateHistory(payload, ports.appStatePort, ports.stateRepo),
  );
}
