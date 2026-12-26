import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import {
  AnalyticsOverviewRequestSchema,
  DateKeySchema,
  GoalCreateRequestSchema,
  GoalIdRequestSchema,
  GoalListRequestSchema,
  GoalToggleMilestoneRequestSchema,
  GoalTransitionStatusRequestSchema,
  GoalUpdateRequestSchema,
  HabitCreateRequestSchema,
  HabitDayLogsRequestSchema,
  HabitIdRequestSchema,
  HabitListRequestSchema,
  HabitLogDayRequestSchema,
  HabitMonthlyStatsRequestSchema,
  HabitUpdateRequestSchema,
  IPC_CHANNELS,
  JournalAddSectionRequestSchema,
  JournalDeleteSectionRequestSchema,
  JournalExportMdRequestSchema,
  JournalExportZipRequestSchema,
  JournalSaveRequestSchema,
  JournalSearchRequestSchema,
  StateCreateRequestSchema,
  StateDayLogsRequestSchema,
  StateHistoryRequestSchema,
  StateIdRequestSchema,
  StateListRequestSchema,
  StateLogDayRequestSchema,
  StateUpdateRequestSchema,
  UserConfigUpdateSchema,
  VaultCreateRequestSchema,
  VaultPathRequestSchema,
} from '@cadenze/shared';
import { getAnalyticsOverview } from '../../application/use-cases/analytics/getAnalyticsOverview';
import { getRelationshipGraph } from '../../application/use-cases/analytics/getRelationshipGraph';
import { getAppHealth } from '../../application/use-cases/getAppHealth';
import { createGoal } from '../../application/use-cases/goal/createGoal';
import { deleteGoal } from '../../application/use-cases/goal/deleteGoal';
import { listGoals } from '../../application/use-cases/goal/listGoals';
import { toggleGoalMilestone } from '../../application/use-cases/goal/toggleGoalMilestone';
import { transitionGoalStatus } from '../../application/use-cases/goal/transitionGoalStatus';
import { updateGoal } from '../../application/use-cases/goal/updateGoal';
import { archiveHabit } from '../../application/use-cases/habit/archiveHabit';
import { createHabit } from '../../application/use-cases/habit/createHabit';
import { deleteHabit } from '../../application/use-cases/habit/deleteHabit';
import { getHabitDayLogs } from '../../application/use-cases/habit/getHabitDayLogs';
import { getHabitMonthlyStats } from '../../application/use-cases/habit/getHabitMonthlyStats';
import { listHabits } from '../../application/use-cases/habit/listHabits';
import { logHabitDay } from '../../application/use-cases/habit/logHabitDay';
import { updateHabit } from '../../application/use-cases/habit/updateHabit';
import { addJournalSection } from '../../application/use-cases/journal/addJournalSection';
import { deleteJournalDay } from '../../application/use-cases/journal/deleteJournalDay';
import { deleteJournalSection } from '../../application/use-cases/journal/deleteJournalSection';
import { exportJournalMd } from '../../application/use-cases/journal/exportJournalMd';
import { exportJournalZip } from '../../application/use-cases/journal/exportJournalZip';
import { getJournalDay } from '../../application/use-cases/journal/getJournalDay';
import { listJournalDates } from '../../application/use-cases/journal/listJournalDates';
import { listReferenceables } from '../../application/use-cases/journal/listReferenceables';
import { saveJournalDay } from '../../application/use-cases/journal/saveJournalDay';
import { searchJournal } from '../../application/use-cases/journal/searchJournal';
import { getUserConfig } from '../../application/use-cases/user/getUserConfig';
import { archiveState } from '../../application/use-cases/state/archiveState';
import { createState } from '../../application/use-cases/state/createState';
import { deleteState } from '../../application/use-cases/state/deleteState';
import { getStateDayLogs } from '../../application/use-cases/state/getStateDayLogs';
import { getStateHistory } from '../../application/use-cases/state/getStateHistory';
import { listStates } from '../../application/use-cases/state/listStates';
import { logStateDay } from '../../application/use-cases/state/logStateDay';
import { updateState } from '../../application/use-cases/state/updateState';
import { updateUserConfig } from '../../application/use-cases/user/updateUserConfig';
import { createVault } from '../../application/use-cases/vault/createVault';
import { getVaultStatus } from '../../application/use-cases/vault/getVaultStatus';
import { openVault } from '../../application/use-cases/vault/openVault';
import { relocateVault } from '../../application/use-cases/vault/relocateVault';
import { AppStateFsAdapter } from '../fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from '../fs-adapters/configFsAdapter';
import { FileExportFsAdapter } from '../fs-adapters/fileExportFsAdapter';
import { GoalFsAdapter } from '../fs-adapters/goalFsAdapter';
import { HabitFsAdapter } from '../fs-adapters/habitFsAdapter';
import { JournalFsAdapter } from '../fs-adapters/journalFsAdapter';
import { OnboardingSeedFsAdapter } from '../fs-adapters/onboardingSeedFsAdapter';
import { StateFsAdapter } from '../fs-adapters/stateFsAdapter';
import { VaultFsAdapter } from '../fs-adapters/vaultFsAdapter';

/**
 * Registra los handlers IPC del proceso Main validando contratos con @cadenze/shared.
 */
export function registerIpcHandlers(): void {
  const appStatePort = new AppStateFsAdapter(app.getPath('userData'));
  const vaultPort = new VaultFsAdapter(async () => {
    const options: Electron.OpenDialogOptions = {
      properties: ['openDirectory', 'createDirectory'],
    };
    const focusedWindow = BrowserWindow.getFocusedWindow();
    const result = focusedWindow
      ? await dialog.showOpenDialog(focusedWindow, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0] ?? null;
  });
  const configPort = new ConfigFsAdapter();
  const onboardingSeedPort = new OnboardingSeedFsAdapter();
  const journalStorage = new JournalFsAdapter();
  const habitRepo = new HabitFsAdapter();
  const stateRepo = new StateFsAdapter();
  const goalRepo = new GoalFsAdapter();
  const exportDialog = new FileExportFsAdapter();

  const channelsToReset = [
    IPC_CHANNELS.APP_PING,
    IPC_CHANNELS.VAULT_STATUS,
    IPC_CHANNELS.VAULT_SELECT,
    IPC_CHANNELS.VAULT_CREATE,
    IPC_CHANNELS.VAULT_OPEN,
    IPC_CHANNELS.VAULT_RELOCATE,
    IPC_CHANNELS.CONFIG_GET,
    IPC_CHANNELS.CONFIG_UPDATE,
    IPC_CHANNELS.JOURNAL_GET_DAY,
    IPC_CHANNELS.JOURNAL_SAVE_DAY,
    IPC_CHANNELS.JOURNAL_ADD_SECTION,
    IPC_CHANNELS.JOURNAL_DELETE_SECTION,
    IPC_CHANNELS.JOURNAL_DELETE_DAY,
    IPC_CHANNELS.JOURNAL_LIST_DATES,
    IPC_CHANNELS.JOURNAL_SEARCH,
    IPC_CHANNELS.JOURNAL_EXPORT_MD,
    IPC_CHANNELS.JOURNAL_EXPORT_ZIP,
    IPC_CHANNELS.JOURNAL_LIST_REFERENCEABLES,
    IPC_CHANNELS.HABIT_LIST,
    IPC_CHANNELS.HABIT_CREATE,
    IPC_CHANNELS.HABIT_UPDATE,
    IPC_CHANNELS.HABIT_ARCHIVE,
    IPC_CHANNELS.HABIT_DELETE,
    IPC_CHANNELS.HABIT_LOG_DAY,
    IPC_CHANNELS.HABIT_GET_DAY_LOGS,
    IPC_CHANNELS.HABIT_GET_MONTHLY_STATS,
    IPC_CHANNELS.STATE_LIST,
    IPC_CHANNELS.STATE_CREATE,
    IPC_CHANNELS.STATE_UPDATE,
    IPC_CHANNELS.STATE_ARCHIVE,
    IPC_CHANNELS.STATE_DELETE,
    IPC_CHANNELS.STATE_LOG_DAY,
    IPC_CHANNELS.STATE_GET_DAY_LOGS,
    IPC_CHANNELS.STATE_GET_HISTORY,
    IPC_CHANNELS.GOAL_LIST,
    IPC_CHANNELS.GOAL_CREATE,
    IPC_CHANNELS.GOAL_UPDATE,
    IPC_CHANNELS.GOAL_TRANSITION_STATUS,
    IPC_CHANNELS.GOAL_TOGGLE_MILESTONE,
    IPC_CHANNELS.GOAL_DELETE,
    IPC_CHANNELS.ANALYTICS_GET_OVERVIEW,
    IPC_CHANNELS.ANALYTICS_GET_GRAPH,
  ];
  for (const channel of channelsToReset) {
    ipcMain.removeHandler(channel);
  }

  ipcMain.handle(IPC_CHANNELS.APP_PING, async () => {
    return getAppHealth({
      appVersion: app.getVersion(),
      platform: process.platform,
      electronVersion: process.versions.electron ?? 'unknown',
      nodeVersion: process.versions.node,
    });
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_STATUS, async () => {
    return getVaultStatus(appStatePort, vaultPort);
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_SELECT, async () => {
    return vaultPort.selectVaultDirectory();
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_CREATE, async (_event, rawPayload) => {
    const payload = VaultCreateRequestSchema.parse(rawPayload);
    return createVault(payload, {
      appStatePort,
      vaultPort,
      configPort,
      onboardingSeedPort,
    });
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_OPEN, async (_event, rawPayload) => {
    const payload = VaultPathRequestSchema.parse(rawPayload);
    return openVault(payload, {
      appStatePort,
      vaultPort,
      configPort,
      onboardingSeedPort,
    });
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_RELOCATE, async (_event, rawPayload) => {
    const payload = VaultPathRequestSchema.parse(rawPayload);
    return relocateVault(payload, {
      appStatePort,
      vaultPort,
      configPort,
      onboardingSeedPort,
    });
  });

  ipcMain.handle(IPC_CHANNELS.CONFIG_GET, async () => {
    return getUserConfig(appStatePort, configPort);
  });

  ipcMain.handle(IPC_CHANNELS.CONFIG_UPDATE, async (_event, rawPayload) => {
    const payload = UserConfigUpdateSchema.parse(rawPayload);
    return updateUserConfig(payload, appStatePort, configPort);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_GET_DAY, async (_event, rawDate) => {
    const date = DateKeySchema.parse(rawDate);
    return getJournalDay(date, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_SAVE_DAY, async (_event, rawPayload) => {
    const payload = JournalSaveRequestSchema.parse(rawPayload);
    return saveJournalDay(payload, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_ADD_SECTION, async (_event, rawPayload) => {
    const payload = JournalAddSectionRequestSchema.parse(rawPayload);
    return addJournalSection(payload, appStatePort, configPort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_DELETE_SECTION, async (_event, rawPayload) => {
    const payload = JournalDeleteSectionRequestSchema.parse(rawPayload);
    return deleteJournalSection(payload, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_DELETE_DAY, async (_event, rawDate) => {
    const date = DateKeySchema.parse(rawDate);
    return deleteJournalDay(date, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_LIST_DATES, async () => {
    return listJournalDates(appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_SEARCH, async (_event, rawPayload) => {
    const payload = JournalSearchRequestSchema.parse(rawPayload);
    return searchJournal(payload, appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_EXPORT_MD, async (_event, rawPayload) => {
    const payload = JournalExportMdRequestSchema.parse(rawPayload);
    return exportJournalMd(payload, appStatePort, journalStorage, exportDialog);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_EXPORT_ZIP, async (_event, rawPayload) => {
    const payload = JournalExportZipRequestSchema.parse(rawPayload);
    return exportJournalZip(payload, appStatePort, journalStorage, exportDialog);
  });

  ipcMain.handle(IPC_CHANNELS.JOURNAL_LIST_REFERENCEABLES, async () => {
    return listReferenceables(appStatePort, journalStorage);
  });

  ipcMain.handle(IPC_CHANNELS.HABIT_LIST, async (_event, rawPayload) => {
    const payload = HabitListRequestSchema.parse(rawPayload ?? {});
    return listHabits(payload, appStatePort, habitRepo);
  });

  ipcMain.handle(IPC_CHANNELS.HABIT_CREATE, async (_event, rawPayload) => {
    const payload = HabitCreateRequestSchema.parse(rawPayload);
    return createHabit(payload, appStatePort, habitRepo);
  });

  ipcMain.handle(IPC_CHANNELS.HABIT_UPDATE, async (_event, rawPayload) => {
    const payload = HabitUpdateRequestSchema.parse(rawPayload);
    return updateHabit(payload, appStatePort, habitRepo);
  });

  ipcMain.handle(IPC_CHANNELS.HABIT_ARCHIVE, async (_event, rawPayload) => {
    const payload = HabitIdRequestSchema.parse(rawPayload);
    return archiveHabit(payload, appStatePort, habitRepo);
  });

  ipcMain.handle(IPC_CHANNELS.HABIT_DELETE, async (_event, rawPayload) => {
    const payload = HabitIdRequestSchema.parse(rawPayload);
    return deleteHabit(payload, appStatePort, habitRepo);
  });

  ipcMain.handle(IPC_CHANNELS.HABIT_LOG_DAY, async (_event, rawPayload) => {
    const payload = HabitLogDayRequestSchema.parse(rawPayload);
    return logHabitDay(payload, appStatePort, habitRepo);
  });

  ipcMain.handle(IPC_CHANNELS.HABIT_GET_DAY_LOGS, async (_event, rawPayload) => {
    const payload = HabitDayLogsRequestSchema.parse(rawPayload);
    return getHabitDayLogs(payload, appStatePort, habitRepo);
  });

  ipcMain.handle(IPC_CHANNELS.HABIT_GET_MONTHLY_STATS, async (_event, rawPayload) => {
    const payload = HabitMonthlyStatsRequestSchema.parse(rawPayload);
    return getHabitMonthlyStats(payload, appStatePort, habitRepo);
  });

  ipcMain.handle(IPC_CHANNELS.STATE_LIST, async (_event, rawPayload) => {
    const payload = StateListRequestSchema.parse(rawPayload ?? {});
    return listStates(payload, appStatePort, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.STATE_CREATE, async (_event, rawPayload) => {
    const payload = StateCreateRequestSchema.parse(rawPayload);
    return createState(payload, appStatePort, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.STATE_UPDATE, async (_event, rawPayload) => {
    const payload = StateUpdateRequestSchema.parse(rawPayload);
    return updateState(payload, appStatePort, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.STATE_ARCHIVE, async (_event, rawPayload) => {
    const payload = StateIdRequestSchema.parse(rawPayload);
    return archiveState(payload, appStatePort, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.STATE_DELETE, async (_event, rawPayload) => {
    const payload = StateIdRequestSchema.parse(rawPayload);
    return deleteState(payload, appStatePort, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.STATE_LOG_DAY, async (_event, rawPayload) => {
    const payload = StateLogDayRequestSchema.parse(rawPayload);
    return logStateDay(payload, appStatePort, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.STATE_GET_DAY_LOGS, async (_event, rawPayload) => {
    const payload = StateDayLogsRequestSchema.parse(rawPayload);
    return getStateDayLogs(payload, appStatePort, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.STATE_GET_HISTORY, async (_event, rawPayload) => {
    const payload = StateHistoryRequestSchema.parse(rawPayload);
    return getStateHistory(payload, appStatePort, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.GOAL_LIST, async (_event, rawPayload) => {
    const payload = GoalListRequestSchema.parse(rawPayload ?? {});
    return listGoals(payload, appStatePort, goalRepo, habitRepo, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.GOAL_CREATE, async (_event, rawPayload) => {
    const payload = GoalCreateRequestSchema.parse(rawPayload);
    return createGoal(payload, appStatePort, goalRepo, habitRepo, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.GOAL_UPDATE, async (_event, rawPayload) => {
    const payload = GoalUpdateRequestSchema.parse(rawPayload);
    return updateGoal(payload, appStatePort, goalRepo, habitRepo, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.GOAL_TRANSITION_STATUS, async (_event, rawPayload) => {
    const payload = GoalTransitionStatusRequestSchema.parse(rawPayload);
    return transitionGoalStatus(payload, appStatePort, goalRepo, habitRepo, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.GOAL_TOGGLE_MILESTONE, async (_event, rawPayload) => {
    const payload = GoalToggleMilestoneRequestSchema.parse(rawPayload);
    return toggleGoalMilestone(payload, appStatePort, goalRepo, habitRepo, stateRepo);
  });

  ipcMain.handle(IPC_CHANNELS.GOAL_DELETE, async (_event, rawPayload) => {
    const payload = GoalIdRequestSchema.parse(rawPayload);
    return deleteGoal(payload, appStatePort, goalRepo);
  });

  ipcMain.handle(IPC_CHANNELS.ANALYTICS_GET_OVERVIEW, async (_event, rawPayload) => {
    const payload = AnalyticsOverviewRequestSchema.parse(rawPayload ?? {});
    return getAnalyticsOverview(payload, appStatePort, habitRepo, stateRepo, goalRepo);
  });

  ipcMain.handle(IPC_CHANNELS.ANALYTICS_GET_GRAPH, async () => {
    return getRelationshipGraph(appStatePort, habitRepo, stateRepo, goalRepo, journalStorage);
  });
}
