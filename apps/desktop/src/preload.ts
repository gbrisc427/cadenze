import { contextBridge, ipcRenderer } from 'electron';
import type { IPC_CHANNELS } from '@cadenze/shared';
import type {
  AnalyticsOverviewRequest,
  CadenzeApi,
  GoalCreateRequest,
  GoalIdRequest,
  GoalListRequest,
  GoalToggleMilestoneRequest,
  GoalTransitionStatusRequest,
  GoalUpdateRequest,
  HabitCreateRequest,
  HabitDayLogsRequest,
  HabitIdRequest,
  HabitListRequest,
  HabitLogDayRequest,
  HabitMonthlyStatsRequest,
  HabitUpdateRequest,
  IpcChannel,
  JournalAddSectionRequest,
  JournalDeleteSectionRequest,
  JournalExportMdRequest,
  JournalExportZipRequest,
  JournalSaveRequest,
  JournalSearchRequest,
  StateCreateRequest,
  StateDayLogsRequest,
  StateHistoryRequest,
  StateIdRequest,
  StateListRequest,
  StateLogDayRequest,
  StateUpdateRequest,
  UserConfigUpdate,
  VaultCreateRequest,
  VaultPathRequest,
} from '@cadenze/shared';

/**
 * Electron preload scripts running with `sandbox: true` can only `require('electron')` at runtime.
 * Keep channel names as typed literals synced against `@cadenze/shared`'s `IpcChannel` union.
 */
const CHANNELS = {
  APP_PING: 'app:ping',
  VAULT_STATUS: 'vault:status',
  VAULT_SELECT: 'vault:select',
  VAULT_CREATE: 'vault:create',
  VAULT_OPEN: 'vault:open',
  VAULT_RELOCATE: 'vault:relocate',
  CONFIG_GET: 'config:get',
  CONFIG_UPDATE: 'config:update',
  JOURNAL_GET_DAY: 'journal:getDay',
  JOURNAL_SAVE_DAY: 'journal:saveDay',
  JOURNAL_ADD_SECTION: 'journal:addSection',
  JOURNAL_DELETE_SECTION: 'journal:deleteSection',
  JOURNAL_DELETE_DAY: 'journal:deleteDay',
  JOURNAL_LIST_DATES: 'journal:listDates',
  JOURNAL_SEARCH: 'journal:search',
  JOURNAL_EXPORT_MD: 'journal:exportMd',
  JOURNAL_EXPORT_ZIP: 'journal:exportZip',
  JOURNAL_LIST_REFERENCEABLES: 'journal:listReferenceables',
  HABIT_LIST: 'habit:list',
  HABIT_CREATE: 'habit:create',
  HABIT_UPDATE: 'habit:update',
  HABIT_ARCHIVE: 'habit:archive',
  HABIT_DELETE: 'habit:delete',
  HABIT_LOG_DAY: 'habit:logDay',
  HABIT_GET_DAY_LOGS: 'habit:getDayLogs',
  HABIT_GET_MONTHLY_STATS: 'habit:getMonthlyStats',
  STATE_LIST: 'state:list',
  STATE_CREATE: 'state:create',
  STATE_UPDATE: 'state:update',
  STATE_ARCHIVE: 'state:archive',
  STATE_DELETE: 'state:delete',
  STATE_LOG_DAY: 'state:logDay',
  STATE_GET_DAY_LOGS: 'state:getDayLogs',
  STATE_GET_HISTORY: 'state:getHistory',
  GOAL_LIST: 'goal:list',
  GOAL_CREATE: 'goal:create',
  GOAL_UPDATE: 'goal:update',
  GOAL_TRANSITION_STATUS: 'goal:transitionStatus',
  GOAL_TOGGLE_MILESTONE: 'goal:toggleMilestone',
  GOAL_DELETE: 'goal:delete',
  ANALYTICS_GET_OVERVIEW: 'analytics:getOverview',
  ANALYTICS_GET_GRAPH: 'analytics:getGraph',
} as const satisfies typeof IPC_CHANNELS;

const api: CadenzeApi = {
  ping: () => ipcRenderer.invoke(CHANNELS.APP_PING),
  vault: {
    getStatus: () => ipcRenderer.invoke(CHANNELS.VAULT_STATUS),
    selectFolder: () => ipcRenderer.invoke(CHANNELS.VAULT_SELECT),
    create: (payload: VaultCreateRequest) =>
      ipcRenderer.invoke(CHANNELS.VAULT_CREATE, payload),
    open: (payload: VaultPathRequest) =>
      ipcRenderer.invoke(CHANNELS.VAULT_OPEN, payload),
    relocate: (payload: VaultPathRequest) =>
      ipcRenderer.invoke(CHANNELS.VAULT_RELOCATE, payload),
  },
  config: {
    get: () => ipcRenderer.invoke(CHANNELS.CONFIG_GET),
    update: (payload: UserConfigUpdate) =>
      ipcRenderer.invoke(CHANNELS.CONFIG_UPDATE, payload),
  },
  journal: {
    getDay: (date: string) => ipcRenderer.invoke(CHANNELS.JOURNAL_GET_DAY, { date }),
    saveDay: (payload: JournalSaveRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_SAVE_DAY, payload),
    addSection: (payload: JournalAddSectionRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_ADD_SECTION, payload),
    deleteSection: (payload: JournalDeleteSectionRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_DELETE_SECTION, payload),
    deleteDay: (date: string) => ipcRenderer.invoke(CHANNELS.JOURNAL_DELETE_DAY, { date }),
    listDates: () => ipcRenderer.invoke(CHANNELS.JOURNAL_LIST_DATES),
    search: (payload: JournalSearchRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_SEARCH, payload),
    exportMd: (payload: JournalExportMdRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_EXPORT_MD, payload),
    exportZip: (payload: JournalExportZipRequest) =>
      ipcRenderer.invoke(CHANNELS.JOURNAL_EXPORT_ZIP, payload),
    listReferenceables: () => ipcRenderer.invoke(CHANNELS.JOURNAL_LIST_REFERENCEABLES),
  },
  habits: {
    list: (payload?: HabitListRequest) =>
      ipcRenderer.invoke(CHANNELS.HABIT_LIST, payload),
    create: (payload: HabitCreateRequest) =>
      ipcRenderer.invoke(CHANNELS.HABIT_CREATE, payload),
    update: (payload: HabitUpdateRequest) =>
      ipcRenderer.invoke(CHANNELS.HABIT_UPDATE, payload),
    archive: (payload: HabitIdRequest) =>
      ipcRenderer.invoke(CHANNELS.HABIT_ARCHIVE, payload),
    delete: (payload: HabitIdRequest) =>
      ipcRenderer.invoke(CHANNELS.HABIT_DELETE, payload),
    logDay: (payload: HabitLogDayRequest) =>
      ipcRenderer.invoke(CHANNELS.HABIT_LOG_DAY, payload),
    getDayLogs: (payload: HabitDayLogsRequest) =>
      ipcRenderer.invoke(CHANNELS.HABIT_GET_DAY_LOGS, payload),
    getMonthlyStats: (payload: HabitMonthlyStatsRequest) =>
      ipcRenderer.invoke(CHANNELS.HABIT_GET_MONTHLY_STATS, payload),
  },
  states: {
    list: (payload?: StateListRequest) =>
      ipcRenderer.invoke(CHANNELS.STATE_LIST, payload),
    create: (payload: StateCreateRequest) =>
      ipcRenderer.invoke(CHANNELS.STATE_CREATE, payload),
    update: (payload: StateUpdateRequest) =>
      ipcRenderer.invoke(CHANNELS.STATE_UPDATE, payload),
    archive: (payload: StateIdRequest) =>
      ipcRenderer.invoke(CHANNELS.STATE_ARCHIVE, payload),
    delete: (payload: StateIdRequest) =>
      ipcRenderer.invoke(CHANNELS.STATE_DELETE, payload),
    logDay: (payload: StateLogDayRequest) =>
      ipcRenderer.invoke(CHANNELS.STATE_LOG_DAY, payload),
    getDayLogs: (payload: StateDayLogsRequest) =>
      ipcRenderer.invoke(CHANNELS.STATE_GET_DAY_LOGS, payload),
    getHistory: (payload: StateHistoryRequest) =>
      ipcRenderer.invoke(CHANNELS.STATE_GET_HISTORY, payload),
  },
  goals: {
    list: (payload?: GoalListRequest) =>
      ipcRenderer.invoke(CHANNELS.GOAL_LIST, payload),
    create: (payload: GoalCreateRequest) =>
      ipcRenderer.invoke(CHANNELS.GOAL_CREATE, payload),
    update: (payload: GoalUpdateRequest) =>
      ipcRenderer.invoke(CHANNELS.GOAL_UPDATE, payload),
    transitionStatus: (payload: GoalTransitionStatusRequest) =>
      ipcRenderer.invoke(CHANNELS.GOAL_TRANSITION_STATUS, payload),
    toggleMilestone: (payload: GoalToggleMilestoneRequest) =>
      ipcRenderer.invoke(CHANNELS.GOAL_TOGGLE_MILESTONE, payload),
    delete: (payload: GoalIdRequest) =>
      ipcRenderer.invoke(CHANNELS.GOAL_DELETE, payload),
  },
  analytics: {
    getOverview: (payload?: AnalyticsOverviewRequest) =>
      ipcRenderer.invoke(CHANNELS.ANALYTICS_GET_OVERVIEW, payload),
    getGraph: () => ipcRenderer.invoke(CHANNELS.ANALYTICS_GET_GRAPH),
  },
};

contextBridge.exposeInMainWorld('cadenzeApi', api);
