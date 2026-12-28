import type {
  AnalyticsOverviewRequest,
  AnalyticsOverviewResult,
  RelationshipGraphResult,
} from '../schemas/analytics.schema';
import type { AppPingResponse } from '../schemas/app.schema';
import type {
  GoalCreateRequest,
  GoalIdRequest,
  GoalListRequest,
  GoalToggleMilestoneRequest,
  GoalTransitionStatusRequest,
  GoalUpdateRequest,
  GoalWithProgress,
} from '../schemas/goal.schema';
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
} from '../schemas/habit.schema';
import type {
  JournalAddSectionRequest,
  JournalDayResult,
  JournalDeleteSectionRequest,
  JournalExportMdRequest,
  JournalExportResult,
  JournalExportZipRequest,
  JournalSaveRequest,
  JournalSearchHit,
  JournalSearchRequest,
  ReferenceableEntity,
} from '../schemas/journal.schema';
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
} from '../schemas/state.schema';
import type { UserConfig, UserConfigUpdate } from '../schemas/user-config.schema';
import type {
  VaultCreateRequest,
  VaultPathRequest,
  VaultSessionResult,
  VaultStatus,
} from '../schemas/vault.schema';

/**
 * Contrato tipado expuesto en `window.cadenzeApi` por `preload.ts`.
 * `apps/web` solo consume esta interfaz a traves de sus Gateways desacoplados.
 */
export interface CadenzeApi {
  ping: () => Promise<AppPingResponse>;
  vault: {
    getStatus: () => Promise<VaultStatus>;
    selectFolder: () => Promise<string | null>;
    create: (payload: VaultCreateRequest) => Promise<VaultSessionResult>;
    open: (payload: VaultPathRequest) => Promise<VaultSessionResult>;
    relocate: (payload: VaultPathRequest) => Promise<VaultSessionResult>;
  };
  config: {
    get: () => Promise<UserConfig>;
    update: (payload: UserConfigUpdate) => Promise<UserConfig>;
  };
  journal: {
    getDay: (date: string) => Promise<JournalDayResult>;
    saveDay: (payload: JournalSaveRequest) => Promise<JournalDayResult>;
    addSection: (payload: JournalAddSectionRequest) => Promise<JournalDayResult>;
    deleteSection: (payload: JournalDeleteSectionRequest) => Promise<JournalDayResult>;
    deleteDay: (date: string) => Promise<void>;
    listDates: () => Promise<string[]>;
    search: (payload: JournalSearchRequest) => Promise<JournalSearchHit[]>;
    exportMd: (payload: JournalExportMdRequest) => Promise<JournalExportResult>;
    exportZip: (payload: JournalExportZipRequest) => Promise<JournalExportResult>;
    listReferenceables: () => Promise<ReferenceableEntity[]>;
  };
  habits: {
    list: (payload?: HabitListRequest) => Promise<HabitDefinition[]>;
    create: (payload: HabitCreateRequest) => Promise<HabitDefinition>;
    update: (payload: HabitUpdateRequest) => Promise<HabitDefinition>;
    archive: (payload: HabitIdRequest) => Promise<HabitDefinition>;
    delete: (payload: HabitIdRequest) => Promise<void>;
    logDay: (payload: HabitLogDayRequest) => Promise<HabitDayLogsResult>;
    getDayLogs: (payload: HabitDayLogsRequest) => Promise<HabitDayLogsResult>;
    getMonthlyStats: (payload: HabitMonthlyStatsRequest) => Promise<HabitMonthlyStats>;
  };
  states: {
    list: (payload?: StateListRequest) => Promise<StateDefinition[]>;
    create: (payload: StateCreateRequest) => Promise<StateDefinition>;
    update: (payload: StateUpdateRequest) => Promise<StateDefinition>;
    archive: (payload: StateIdRequest) => Promise<StateDefinition>;
    delete: (payload: StateIdRequest) => Promise<void>;
    logDay: (payload: StateLogDayRequest) => Promise<StateDayLogsResult>;
    getDayLogs: (payload: StateDayLogsRequest) => Promise<StateDayLogsResult>;
    getHistory: (payload: StateHistoryRequest) => Promise<StateHistoryResult>;
  };
  goals: {
    list: (payload?: GoalListRequest) => Promise<GoalWithProgress[]>;
    create: (payload: GoalCreateRequest) => Promise<GoalWithProgress>;
    update: (payload: GoalUpdateRequest) => Promise<GoalWithProgress>;
    transitionStatus: (payload: GoalTransitionStatusRequest) => Promise<GoalWithProgress>;
    toggleMilestone: (payload: GoalToggleMilestoneRequest) => Promise<GoalWithProgress>;
    delete: (payload: GoalIdRequest) => Promise<void>;
  };
  analytics: {
    getOverview: (payload?: AnalyticsOverviewRequest) => Promise<AnalyticsOverviewResult>;
    getGraph: () => Promise<RelationshipGraphResult>;
  };
}
