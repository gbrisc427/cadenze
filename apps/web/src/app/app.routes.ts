import { Routes } from '@angular/router';
import { vaultGuard } from './core/guards/vault.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'welcome',
    loadComponent: () =>
      import('./features/welcome/welcome.component').then((m) => m.WelcomeComponent),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    canActivate: [vaultGuard],
  },
  {
    path: 'habits',
    loadComponent: () =>
      import('./features/habits/habits-page.component').then((m) => m.HabitsPageComponent),
    canActivate: [vaultGuard],
  },
  {
    path: 'states',
    loadComponent: () =>
      import('./features/states/states-page.component').then((m) => m.StatesPageComponent),
    canActivate: [vaultGuard],
  },
  {
    path: 'goals',
    loadComponent: () =>
      import('./features/goals/goals-page.component').then((m) => m.GoalsPageComponent),
    canActivate: [vaultGuard],
  },
  {
    path: 'analytics',
    loadComponent: () =>
      import('./features/analytics/analytics.component').then((m) => m.AnalyticsComponent),
    canActivate: [vaultGuard],
  },
  {
    path: 'manual',
    loadComponent: () =>
      import('./features/manual/manual-page.component').then((m) => m.ManualPageComponent),
    canActivate: [vaultGuard],
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent),
    canActivate: [vaultGuard],
  },
  { path: '**', redirectTo: 'dashboard' },
];
