import { Routes } from '@angular/router';
import { vaultGuard } from './core/guards/vault.guard';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { GoalsPageComponent } from './features/goals/goals-page.component';
import { HabitsPageComponent } from './features/habits/habits-page.component';
import { SettingsComponent } from './features/settings/settings.component';
import { StatesPageComponent } from './features/states/states-page.component';
import { WelcomeComponent } from './features/welcome/welcome.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'welcome', component: WelcomeComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [vaultGuard] },
  { path: 'habits', component: HabitsPageComponent, canActivate: [vaultGuard] },
  { path: 'states', component: StatesPageComponent, canActivate: [vaultGuard] },
  { path: 'goals', component: GoalsPageComponent, canActivate: [vaultGuard] },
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
  { path: 'settings', component: SettingsComponent, canActivate: [vaultGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
