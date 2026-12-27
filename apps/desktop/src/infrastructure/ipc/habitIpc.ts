import {
  HabitCreateRequestSchema,
  HabitDayLogsRequestSchema,
  HabitIdRequestSchema,
  HabitListRequestSchema,
  HabitLogDayRequestSchema,
  HabitMonthlyStatsRequestSchema,
  HabitUpdateRequestSchema,
  IPC_CHANNELS,
} from '@cadenze/shared';
import { archiveHabit } from '../../application/use-cases/habit/archiveHabit';
import { createHabit } from '../../application/use-cases/habit/createHabit';
import { deleteHabit } from '../../application/use-cases/habit/deleteHabit';
import { getHabitDayLogs } from '../../application/use-cases/habit/getHabitDayLogs';
import { getHabitMonthlyStats } from '../../application/use-cases/habit/getHabitMonthlyStats';
import { listHabits } from '../../application/use-cases/habit/listHabits';
import { logHabitDay } from '../../application/use-cases/habit/logHabitDay';
import { updateHabit } from '../../application/use-cases/habit/updateHabit';
import type { DesktopPorts } from '../../compositionRoot';
import { registerValidatedIpcHandler } from './ipcHelper';

export function registerHabitIpcHandlers(ports: DesktopPorts): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.HABIT_LIST,
    HabitListRequestSchema,
    (payload) => listHabits(payload, ports.appStatePort, ports.habitRepo),
    { defaultPayload: {} },
  );

  registerValidatedIpcHandler(IPC_CHANNELS.HABIT_CREATE, HabitCreateRequestSchema, (payload) =>
    createHabit(payload, ports.appStatePort, ports.habitRepo, ports.clock.now(), ports.idGenerator),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.HABIT_UPDATE, HabitUpdateRequestSchema, (payload) =>
    updateHabit(payload, ports.appStatePort, ports.habitRepo),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.HABIT_ARCHIVE, HabitIdRequestSchema, (payload) =>
    archiveHabit(payload, ports.appStatePort, ports.habitRepo),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.HABIT_DELETE, HabitIdRequestSchema, (payload) =>
    deleteHabit(payload, ports.appStatePort, ports.habitRepo, ports.goalStatusSync),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.HABIT_LOG_DAY, HabitLogDayRequestSchema, (payload) =>
    logHabitDay(
      payload,
      ports.appStatePort,
      ports.habitRepo,
      ports.clock.now(),
      ports.goalStatusSync,
    ),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.HABIT_GET_DAY_LOGS,
    HabitDayLogsRequestSchema,
    (payload) => getHabitDayLogs(payload, ports.appStatePort, ports.habitRepo, ports.clock.now()),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.HABIT_GET_MONTHLY_STATS,
    HabitMonthlyStatsRequestSchema,
    (payload) =>
      getHabitMonthlyStats(payload, ports.appStatePort, ports.habitRepo, ports.clock.now()),
  );
}
