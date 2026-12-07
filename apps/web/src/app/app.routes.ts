import { Routes } from '@angular/router';
import { vaultGuard } from './core/guards/vault.guard';
import { AnalyticsComponent } from './features/analytics/analytics.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { SettingsComponent } from './features/settings/settings.component';
import { WelcomeComponent } from './features/welcome/welcome.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'welcome', component: WelcomeComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [vaultGuard] },
  { path: 'analytics', component: AnalyticsComponent, canActivate: [vaultGuard] },
  { path: 'settings', component: SettingsComponent, canActivate: [vaultGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
