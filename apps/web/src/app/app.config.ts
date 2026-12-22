import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { ANALYTICS_GATEWAY } from './core/gateways/analytics.gateway';
import { DesktopIpcAnalyticsGateway } from './core/gateways/desktop-ipc-analytics.gateway';
import { APP_GATEWAY } from './core/gateways/app.gateway';
import { DesktopIpcAppGateway } from './core/gateways/desktop-ipc-app.gateway';
import { GOAL_GATEWAY } from './core/gateways/goal.gateway';
import { DesktopIpcGoalGateway } from './core/gateways/desktop-ipc-goal.gateway';
import { HABIT_GATEWAY } from './core/gateways/habit.gateway';
import { DesktopIpcHabitGateway } from './core/gateways/desktop-ipc-habit.gateway';
import { JOURNAL_GATEWAY } from './core/gateways/journal.gateway';
import { DesktopIpcJournalGateway } from './core/gateways/desktop-ipc-journal.gateway';
import { STATE_GATEWAY } from './core/gateways/state.gateway';
import { DesktopIpcStateGateway } from './core/gateways/desktop-ipc-state.gateway';
import { USER_CONFIG_GATEWAY } from './core/gateways/user-config.gateway';
import { DesktopIpcUserConfigGateway } from './core/gateways/desktop-ipc-user-config.gateway';
import { VAULT_GATEWAY } from './core/gateways/vault.gateway';
import { DesktopIpcVaultGateway } from './core/gateways/desktop-ipc-vault.gateway';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withHashLocation()),
    { provide: APP_GATEWAY, useClass: DesktopIpcAppGateway },
    { provide: VAULT_GATEWAY, useClass: DesktopIpcVaultGateway },
    { provide: USER_CONFIG_GATEWAY, useClass: DesktopIpcUserConfigGateway },
    { provide: JOURNAL_GATEWAY, useClass: DesktopIpcJournalGateway },
    { provide: HABIT_GATEWAY, useClass: DesktopIpcHabitGateway },
    { provide: STATE_GATEWAY, useClass: DesktopIpcStateGateway },
    { provide: GOAL_GATEWAY, useClass: DesktopIpcGoalGateway },
    { provide: ANALYTICS_GATEWAY, useClass: DesktopIpcAnalyticsGateway },
  ],
};
