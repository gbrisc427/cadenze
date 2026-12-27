import type { Provider } from '@angular/core';
import { ANALYTICS_GATEWAY } from './analytics.gateway';
import { APP_GATEWAY } from './app.gateway';
import { BrowserMockAnalyticsGateway } from './browser-mock/browser-mock-analytics.gateway';
import { BrowserMockAppGateway } from './browser-mock/browser-mock-app.gateway';
import { BrowserMockGoalGateway } from './browser-mock/browser-mock-goal.gateway';
import { BrowserMockHabitGateway } from './browser-mock/browser-mock-habit.gateway';
import { BrowserMockJournalGateway } from './browser-mock/browser-mock-journal.gateway';
import { BrowserMockStateGateway } from './browser-mock/browser-mock-state.gateway';
import { BrowserMockUserConfigGateway } from './browser-mock/browser-mock-user-config.gateway';
import { BrowserMockVaultGateway } from './browser-mock/browser-mock-vault.gateway';
import { DesktopIpcAnalyticsGateway } from './desktop-ipc-analytics.gateway';
import { DesktopIpcAppGateway } from './desktop-ipc-app.gateway';
import { DesktopIpcGoalGateway } from './desktop-ipc-goal.gateway';
import { DesktopIpcHabitGateway } from './desktop-ipc-habit.gateway';
import { DesktopIpcJournalGateway } from './desktop-ipc-journal.gateway';
import { DesktopIpcStateGateway } from './desktop-ipc-state.gateway';
import { DesktopIpcUserConfigGateway } from './desktop-ipc-user-config.gateway';
import { DesktopIpcVaultGateway } from './desktop-ipc-vault.gateway';
import { GOAL_GATEWAY } from './goal.gateway';
import { HABIT_GATEWAY } from './habit.gateway';
import { hasDesktopApi } from './ipc-bridge.helper';
import { JOURNAL_GATEWAY } from './journal.gateway';
import { STATE_GATEWAY } from './state.gateway';
import { USER_CONFIG_GATEWAY } from './user-config.gateway';
import { VAULT_GATEWAY } from './vault.gateway';

/**
 * Proveedores de gateways desacoplados: selecciona adaptadores IPC puros en Electron
 * o mocks en memoria cuando se ejecuta en vista previa de navegador.
 */
export function provideCadenzeGateways(): Provider[] {
  const isDesktop = hasDesktopApi();
  return [
    { provide: APP_GATEWAY, useClass: isDesktop ? DesktopIpcAppGateway : BrowserMockAppGateway },
    { provide: VAULT_GATEWAY, useClass: isDesktop ? DesktopIpcVaultGateway : BrowserMockVaultGateway },
    {
      provide: USER_CONFIG_GATEWAY,
      useClass: isDesktop ? DesktopIpcUserConfigGateway : BrowserMockUserConfigGateway,
    },
    {
      provide: JOURNAL_GATEWAY,
      useClass: isDesktop ? DesktopIpcJournalGateway : BrowserMockJournalGateway,
    },
    { provide: HABIT_GATEWAY, useClass: isDesktop ? DesktopIpcHabitGateway : BrowserMockHabitGateway },
    { provide: STATE_GATEWAY, useClass: isDesktop ? DesktopIpcStateGateway : BrowserMockStateGateway },
    { provide: GOAL_GATEWAY, useClass: isDesktop ? DesktopIpcGoalGateway : BrowserMockGoalGateway },
    {
      provide: ANALYTICS_GATEWAY,
      useClass: isDesktop ? DesktopIpcAnalyticsGateway : BrowserMockAnalyticsGateway,
    },
  ];
}
